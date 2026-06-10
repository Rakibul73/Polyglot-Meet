import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { Request } from 'express';
import { AppConfig } from '../../../config';
import { PrismaService } from '../../../database/prisma/prisma.service';
import { RefreshTokenPayload } from '../../domain/auth.types';

@Injectable()
export class JwtRefreshStrategy extends PassportStrategy(Strategy, 'jwt-refresh') {
  constructor(
    config: AppConfig,
    private readonly prisma: PrismaService,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromBodyField('refreshToken'),
      ignoreExpiration: false,
      secretOrKey: config.jwtRefreshSecret,
      passReqToCallback: true,
    });
  }

  async validate(_req: Request, payload: RefreshTokenPayload): Promise<RefreshTokenPayload> {
    const token = await this.prisma.refreshToken.findUnique({
      where: { id: payload.tokenId },
    });

    if (!token || token.isRevoked) {
      throw new UnauthorizedException('Refresh token revoked or not found');
    }

    if (new Date() > token.expiresAt) {
      throw new UnauthorizedException('Refresh token expired');
    }

    return payload;
  }
}
