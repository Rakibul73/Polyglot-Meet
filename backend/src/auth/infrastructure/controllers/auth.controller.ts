import {
  Controller,
  Post,
  Get,
  Body,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { AuthService } from '../../application/commands/auth.service';
import { Public } from '../../../common/infrastructure/decorators/public.decorator';
import { CurrentUser, JwtPayload } from '../../../common/infrastructure/decorators/current-user.decorator';
import {
  registerSchema,
  loginSchema,
  refreshTokenSchema,
  googleLoginSchema,
  RegisterInput,
  LoginInput,
} from '../dto/auth.dto';
import { ZodValidationPipe } from '../../../common/infrastructure/pipes/zod-validation.pipe';
import { AuthResponse } from '../../domain/auth.types';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Public()
  @Post('register')
  @HttpCode(HttpStatus.CREATED)
  async register(
    @Body(new ZodValidationPipe(registerSchema)) body: RegisterInput,
  ): Promise<AuthResponse> {
    return this.authService.register(body);
  }

  @Public()
  @Post('login')
  @HttpCode(HttpStatus.OK)
  async login(
    @Body(new ZodValidationPipe(loginSchema)) body: LoginInput,
  ): Promise<AuthResponse> {
    return this.authService.login(body);
  }

  @Public()
  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  async refresh(
    @Body(new ZodValidationPipe(refreshTokenSchema)) body: { refreshToken: string },
  ): Promise<AuthResponse> {
    return this.authService.refreshToken(body.refreshToken);
  }

  @Public()
  @Post('google')
  @HttpCode(HttpStatus.OK)
  async googleLogin(
    @Body(new ZodValidationPipe(googleLoginSchema)) body: { idToken: string },
  ): Promise<AuthResponse> {
    return this.authService.googleLogin(body.idToken);
  }

  @Post('logout')
  @HttpCode(HttpStatus.NO_CONTENT)
  async logout(
    @Body(new ZodValidationPipe(refreshTokenSchema)) body: { refreshToken: string },
  ): Promise<void> {
    return this.authService.logout(body.refreshToken);
  }

  @Get('me')
  @HttpCode(HttpStatus.OK)
  async getProfile(@CurrentUser() user: JwtPayload): Promise<unknown> {
    return this.authService.validateUser(user.sub);
  }
}
