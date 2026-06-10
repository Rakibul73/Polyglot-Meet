import { Module } from '@nestjs/common';
import { RecordingController } from './infrastructure/controllers/recording.controller';
import { RecordingService } from './application/recording.service';

@Module({
  controllers: [RecordingController],
  providers: [RecordingService],
  exports: [RecordingService],
})
export class RecordingModule {}
