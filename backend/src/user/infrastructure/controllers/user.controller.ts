import {
  Controller,
  Get,
  Patch,
  Body,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { UserService } from '../../application/queries/user.service';
import { UserSettingsService } from '../../application/commands/user-settings.service';
import { CurrentUser, JwtPayload } from '../../../common/infrastructure/decorators/current-user.decorator';
import { UserProfile } from '../../domain/user.types';

@Controller('users')
export class UserController {
  constructor(
    private readonly userService: UserService,
    private readonly userSettingsService: UserSettingsService,
  ) {}

  @Get('profile')
  @HttpCode(HttpStatus.OK)
  async getProfile(@CurrentUser() user: JwtPayload): Promise<UserProfile> {
    return this.userService.getProfile(user.sub);
  }

  @Get('language')
  @HttpCode(HttpStatus.OK)
  async getLanguagePreferences(@CurrentUser() user: JwtPayload): Promise<{ speakLanguage: string; hearLanguage: string }> {
    return this.userService.getLanguagePreferences(user.sub);
  }

  @Patch('language')
  @HttpCode(HttpStatus.OK)
  async updateLanguagePreferences(
    @CurrentUser() user: JwtPayload,
    @Body() body: { speakLanguage?: string; hearLanguage?: string },
  ): Promise<{ speakLanguage: string; hearLanguage: string }> {
    return this.userSettingsService.updateLanguagePreferences(user.sub, body);
  }
}
