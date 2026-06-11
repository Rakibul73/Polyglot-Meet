import { Injectable, Logger } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcryptjs from 'bcryptjs';
import { v4 as uuidv4 } from 'uuid';
import { OAuth2Client } from 'google-auth-library';
import { PrismaService } from '../../../database/prisma/prisma.service';
import { AppConfig } from '../../../config';
import {
  AuthResponse,
  TokenPayload,
  RefreshTokenPayload,
} from '../../domain/auth.types';
import { RegisterInput, LoginInput } from '../../infrastructure/dto/auth.dto';
import { ConflictError, UnauthorizedError } from '../../../common/domain/errors';

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);
  private readonly googleClient: OAuth2Client;

  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
    private readonly config: AppConfig,
  ) {
    this.googleClient = new OAuth2Client();
  }

  async register(input: RegisterInput): Promise<AuthResponse> {
    const existing = await this.prisma.user.findUnique({
      where: { email: input.email },
    });

    if (existing) {
      throw new ConflictError('Email already registered');
    }

    const passwordHash = await bcryptjs.hash(input.password, 12);

    const user = await this.prisma.user.create({
      data: {
        email: input.email,
        passwordHash,
        name: input.name,
        languagePreferences: {
          create: {
            speakLanguage: 'en',
            hearLanguage: 'en',
          },
        },
      },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        avatarUrl: true,
      },
    });

    const tokens = await this.generateTokens({ sub: user.id, email: user.email, role: user.role });

    return {
      ...tokens,
      user,
    };
  }

  async login(input: LoginInput): Promise<AuthResponse> {
    const user = await this.prisma.user.findUnique({
      where: { email: input.email },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        avatarUrl: true,
        passwordHash: true,
        isActive: true,
      },
    });

    if (!user || !user.passwordHash) {
      throw new UnauthorizedError('Invalid email or password');
    }

    if (!user.isActive) {
      throw new UnauthorizedError('Account is deactivated');
    }

    const isValid = await bcryptjs.compare(input.password, user.passwordHash);
    if (!isValid) {
      throw new UnauthorizedError('Invalid email or password');
    }

    const { passwordHash: _, ...safeUser } = user;

    const tokens = await this.generateTokens({ sub: user.id, email: user.email, role: user.role });

    return {
      ...tokens,
      user: safeUser,
    };
  }

  async googleLogin(idToken: string): Promise<AuthResponse> {
    try {
      const ticket = await this.googleClient.verifyIdToken({
        idToken,
        audience: undefined,
      });

      const payload = ticket.getPayload();
      if (!payload || !payload.email) {
        throw new UnauthorizedError('Invalid Google token');
      }

      let user = await this.prisma.user.findUnique({
        where: { email: payload.email },
        select: { id: true, email: true, name: true, role: true, avatarUrl: true, googleId: true },
      });

      if (!user) {
        user = await this.prisma.user.create({
          data: {
            email: payload.email,
            name: payload.name || payload.email.split('@')[0],
            avatarUrl: payload.picture || null,
            googleId: payload.sub,
            languagePreferences: {
              create: {
                speakLanguage: 'en',
                hearLanguage: 'en',
              },
            },
          },
          select: { id: true, email: true, name: true, role: true, avatarUrl: true, googleId: true },
        });
      } else if (!user.googleId) {
        await this.prisma.user.update({
          where: { id: user.id },
          data: { googleId: payload.sub, avatarUrl: payload.picture || user.avatarUrl },
        });
      }

      const { googleId: _g, ...safeUser } = user;
      const tokens = await this.generateTokens({ sub: safeUser.id, email: safeUser.email, role: safeUser.role });

      return {
        ...tokens,
        user: safeUser,
      };
    } catch {
      throw new UnauthorizedError('Invalid Google ID token');
    }
  }

  async refreshToken(refreshTokenStr: string): Promise<AuthResponse> {
    let payload: RefreshTokenPayload;
    try {
      payload = this.jwtService.verify(refreshTokenStr, {
        secret: this.config.jwtRefreshSecret,
      }) as RefreshTokenPayload;
    } catch {
      throw new UnauthorizedError('Invalid or expired refresh token');
    }

    const storedToken = await this.prisma.refreshToken.findUnique({
      where: { id: payload.tokenId },
      include: { user: { select: { id: true, email: true, name: true, role: true, avatarUrl: true } } },
    });

    if (!storedToken || storedToken.isRevoked) {
      throw new UnauthorizedError('Refresh token revoked or not found');
    }

    if (new Date() > storedToken.expiresAt) {
      throw new UnauthorizedError('Refresh token expired');
    }

    await this.prisma.refreshToken.update({
      where: { id: storedToken.id },
      data: { isRevoked: true },
    });

    const tokens = await this.generateTokens({
      sub: storedToken.user.id,
      email: storedToken.user.email,
      role: storedToken.user.role,
    });

    return {
      ...tokens,
      user: storedToken.user,
    };
  }

  async logout(refreshTokenStr: string): Promise<void> {
    let payload: RefreshTokenPayload;
    try {
      payload = this.jwtService.verify(refreshTokenStr, {
        secret: this.config.jwtRefreshSecret,
      }) as RefreshTokenPayload;
    } catch {
      return;
    }

    await this.prisma.refreshToken.updateMany({
      where: { id: payload.tokenId, isRevoked: false },
      data: { isRevoked: true },
    });
  }

  async validateUser(userId: string): Promise<{ id: string; email: string; name: string; role: string; avatarUrl: string | null } | null> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, email: true, name: true, role: true, avatarUrl: true, isActive: true },
    });

    if (!user || !user.isActive) {
      return null;
    }

    return user;
  }

  private async generateTokens(payload: TokenPayload): Promise<{ accessToken: string; refreshToken: string }> {
    const accessToken = this.jwtService.sign(payload, {
      secret: this.config.jwtSecret,
      expiresIn: this.config.jwtExpiresIn,
    });

    const tokenId = uuidv4();
    const refreshToken = this.jwtService.sign(
      { sub: payload.sub, tokenId } as RefreshTokenPayload,
      { secret: this.config.jwtRefreshSecret, expiresIn: this.config.jwtRefreshExpiresIn },
    );

    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 7);

    await this.prisma.refreshToken.create({
      data: {
        id: tokenId,
        userId: payload.sub,
        token: refreshToken,
        expiresAt,
      },
    });

    return { accessToken, refreshToken };
  }
}
