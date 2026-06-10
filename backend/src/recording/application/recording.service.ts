import { Injectable, Logger } from '@nestjs/common';
import { v4 as uuidv4 } from 'uuid';
import { PrismaService } from '../../database/prisma/prisma.service';
import { MinioService } from '../../storage/minio/minio.service';
import { NotFoundError, ForbiddenError } from '../../common/domain/errors';
import { RecordingResponse } from '../domain/recording.types';

@Injectable()
export class RecordingService {
  private readonly logger = new Logger(RecordingService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly minio: MinioService,
  ) {}

  async startRecording(meetingId: string, userId: string): Promise<RecordingResponse> {
    const meeting = await this.prisma.meeting.findUnique({
      where: { id: meetingId },
      select: { id: true, hostId: true, status: true },
    });

    if (!meeting) {
      throw new NotFoundError('Meeting', meetingId);
    }

    if (meeting.hostId !== userId) {
      throw new ForbiddenError('Only the host can start recording');
    }

    if (meeting.status !== 'active') {
      throw new ForbiddenError('Meeting is not active');
    }

    const recording = await this.prisma.recording.create({
      data: {
        meetingId,
        userId,
        fileUrl: '',
        status: 'recording',
      },
    });

    this.logger.log(`Recording started for meeting ${meetingId}`);

    return this.toRecordingResponse(recording);
  }

  async stopRecording(meetingId: string, userId: string, duration?: number, size?: number): Promise<RecordingResponse> {
    const meeting = await this.prisma.meeting.findUnique({
      where: { id: meetingId },
      select: { id: true, hostId: true },
    });

    if (!meeting) {
      throw new NotFoundError('Meeting', meetingId);
    }

    if (meeting.hostId !== userId) {
      throw new ForbiddenError('Only the host can stop recording');
    }

    const activeRecording = await this.prisma.recording.findFirst({
      where: { meetingId, status: 'recording' },
      orderBy: { createdAt: 'desc' },
    });

    if (!activeRecording) {
      throw new NotFoundError('Active recording');
    }

    const objectName = `recordings/${meetingId}/${activeRecording.id}.webm`;
    const buffer = Buffer.from(''); // In production, this would be the actual recording data
    const contentType = 'video/webm';

    await this.minio.uploadToDefaultBucket(objectName, buffer, contentType);
    const fileUrl = await this.minio.getDefaultBucketUrl(objectName);

    const updated = await this.prisma.recording.update({
      where: { id: activeRecording.id },
      data: {
        fileUrl,
        duration: duration || null,
        size: size || null,
        status: 'completed',
      },
    });

    this.logger.log(`Recording stopped for meeting ${meetingId}, saved at ${fileUrl}`);

    return this.toRecordingResponse(updated);
  }

  async getRecordings(meetingId: string): Promise<RecordingResponse[]> {
    const meeting = await this.prisma.meeting.findUnique({
      where: { id: meetingId },
      select: { id: true },
    });

    if (!meeting) {
      throw new NotFoundError('Meeting', meetingId);
    }

    const recordings = await this.prisma.recording.findMany({
      where: { meetingId },
      orderBy: { createdAt: 'desc' },
    });

    return recordings.map((r) => this.toRecordingResponse(r));
  }

  private toRecordingResponse(recording: {
    id: string;
    meetingId: string;
    userId: string | null;
    fileUrl: string;
    duration: number | null;
    size: number | null;
    status: string;
    createdAt: Date;
  }): RecordingResponse {
    return {
      id: recording.id,
      meetingId: recording.meetingId,
      userId: recording.userId,
      fileUrl: recording.fileUrl,
      duration: recording.duration,
      size: recording.size,
      status: recording.status,
      createdAt: recording.createdAt,
    };
  }
}
