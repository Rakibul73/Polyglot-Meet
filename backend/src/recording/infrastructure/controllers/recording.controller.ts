import {
  Controller,
  Get,
  Post,
  Param,
  Body,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { RecordingService } from '../../application/recording.service';
import { CurrentUser, JwtPayload } from '../../../common/infrastructure/decorators/current-user.decorator';
import { RecordingResponse } from '../../domain/recording.types';

@Controller('meetings/:id/recordings')
export class RecordingController {
  constructor(private readonly recordingService: RecordingService) {}

  @Post('start')
  @HttpCode(HttpStatus.CREATED)
  async startRecording(
    @CurrentUser() user: JwtPayload,
    @Param('id') meetingId: string,
  ): Promise<RecordingResponse> {
    return this.recordingService.startRecording(meetingId, user.sub);
  }

  @Post('stop')
  @HttpCode(HttpStatus.OK)
  async stopRecording(
    @CurrentUser() user: JwtPayload,
    @Param('id') meetingId: string,
    @Body() body?: { duration?: number; size?: number },
  ): Promise<RecordingResponse> {
    return this.recordingService.stopRecording(meetingId, user.sub, body?.duration, body?.size);
  }

  @Get()
  @HttpCode(HttpStatus.OK)
  async getRecordings(@Param('id') meetingId: string): Promise<RecordingResponse[]> {
    return this.recordingService.getRecordings(meetingId);
  }
}
