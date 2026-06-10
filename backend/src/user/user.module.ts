import { Module } from '@nestjs/common';
import { UserController } from './infrastructure/controllers/user.controller';
import { UserService } from './application/queries/user.service';
import { UserSettingsService } from './application/commands/user-settings.service';

@Module({
  controllers: [UserController],
  providers: [UserService, UserSettingsService],
  exports: [UserService, UserSettingsService],
})
export class UserModule {}
