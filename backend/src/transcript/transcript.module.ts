import { Module } from '@nestjs/common';
import { TranscriptController } from './infrastructure/controllers/transcript.controller';
import { TranscriptService } from './application/transcript.service';

@Module({
  controllers: [TranscriptController],
  providers: [TranscriptService],
  exports: [TranscriptService],
})
export class TranscriptModule {}
