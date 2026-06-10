import { Module } from '@nestjs/common';
import { MeetingController } from './infrastructure/controllers/meeting.controller';
import { MeetingService } from './application/commands/meeting.service';

@Module({
  controllers: [MeetingController],
  providers: [MeetingService],
  exports: [MeetingService],
})
export class MeetingModule {}
