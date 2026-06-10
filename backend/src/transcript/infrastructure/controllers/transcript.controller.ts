import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Query,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { TranscriptService } from '../../application/transcript.service';
import { CurrentUser, JwtPayload } from '../../../common/infrastructure/decorators/current-user.decorator';
import { ZodValidationPipe } from '../../../common/infrastructure/pipes/zod-validation.pipe';
import { TranscriptResponse } from '../../domain/transcript.types';

@Controller('meetings/:id/transcripts')
export class TranscriptController {
  constructor(private readonly transcriptService: TranscriptService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  async saveTranscript(
    @CurrentUser() user: JwtPayload,
    @Param('id') meetingId: string,
    @Body() body: { originalText: string; detectedLang: string },
  ): Promise<TranscriptResponse> {
    return this.transcriptService.saveTranscript(
      meetingId,
      user.sub,
      body.originalText,
      body.detectedLang,
    );
  }

  @Get()
  @HttpCode(HttpStatus.OK)
  async getTranscripts(
    @Param('id') meetingId: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ): Promise<{
    transcripts: TranscriptResponse[];
    total: number;
    page: number;
    limit: number;
  }> {
    return this.transcriptService.getTranscripts(
      meetingId,
      page ? parseInt(page, 10) : 1,
      limit ? Math.min(parseInt(limit, 10), 100) : 50,
    );
  }
}
