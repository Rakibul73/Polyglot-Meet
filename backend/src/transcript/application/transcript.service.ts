import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../database/prisma/prisma.service';
import { RabbitMqService } from '../../queue/rabbitmq/rabbitmq.service';
import { NotFoundError } from '../../common/domain/errors';
import { TranscriptResponse } from '../domain/transcript.types';

@Injectable()
export class TranscriptService {
  private readonly logger = new Logger(TranscriptService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly rabbitMq: RabbitMqService,
  ) {}

  async saveTranscript(
    meetingId: string,
    userId: string,
    originalText: string,
    detectedLang: string,
  ): Promise<TranscriptResponse> {
    const meeting = await this.prisma.meeting.findUnique({
      where: { id: meetingId },
      select: { id: true },
    });

    if (!meeting) {
      throw new NotFoundError('Meeting', meetingId);
    }

    const transcript = await this.prisma.transcript.create({
      data: {
        meetingId,
        userId,
        originalText,
        detectedLang,
        type: 'original',
      },
      include: {
        user: { select: { name: true } },
        translations: {
          select: { id: true, targetLang: true, translatedText: true, createdAt: true },
        },
      },
    });

    await this.rabbitMq.assertQueue('ai.translation.request', { durable: true });
    await this.rabbitMq.sendToQueue('ai.translation.request', {
      transcriptId: transcript.id,
      meetingId,
      userId,
      originalText,
      detectedLang,
    });

    this.logger.log(`Transcript saved for meeting ${meetingId}, translation queued`);

    return this.toTranscriptResponse(transcript);
  }

  async getTranscripts(
    meetingId: string,
    page = 1,
    limit = 50,
  ): Promise<{ transcripts: TranscriptResponse[]; total: number; page: number; limit: number }> {
    const meeting = await this.prisma.meeting.findUnique({
      where: { id: meetingId },
      select: { id: true },
    });

    if (!meeting) {
      throw new NotFoundError('Meeting', meetingId);
    }

    const skip = (page - 1) * limit;

    const [transcripts, total] = await Promise.all([
      this.prisma.transcript.findMany({
        where: { meetingId },
        include: {
          user: { select: { name: true } },
          translations: {
            select: { id: true, targetLang: true, translatedText: true, createdAt: true },
          },
        },
        orderBy: { createdAt: 'asc' },
        skip,
        take: limit,
      }),
      this.prisma.transcript.count({ where: { meetingId } }),
    ]);

    return {
      transcripts: transcripts.map((t) => this.toTranscriptResponse(t)),
      total,
      page,
      limit,
    };
  }

  private toTranscriptResponse(transcript: {
    id: string;
    meetingId: string;
    userId: string;
    originalText: string;
    detectedLang: string;
    type: string;
    createdAt: Date;
    user: { name: string };
    translations: { id: string; targetLang: string; translatedText: string; createdAt: Date }[];
  }): TranscriptResponse {
    return {
      id: transcript.id,
      meetingId: transcript.meetingId,
      userId: transcript.userId,
      userName: transcript.user.name,
      originalText: transcript.originalText,
      detectedLang: transcript.detectedLang,
      type: transcript.type,
      createdAt: transcript.createdAt,
      translations: transcript.translations.map((tr) => ({
        id: tr.id,
        targetLang: tr.targetLang,
        translatedText: tr.translatedText,
        createdAt: tr.createdAt,
      })),
    };
  }
}
