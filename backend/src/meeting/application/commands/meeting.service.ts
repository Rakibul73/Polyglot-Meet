import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../../database/prisma/prisma.service';
import { RabbitMqService } from '../../../queue/rabbitmq/rabbitmq.service';
import { NotFoundError, ForbiddenError } from '../../../common/domain/errors';
import { MeetingResponse, ParticipantResponse } from '../../domain/meeting.types';
import { CreateMeetingInput, JoinMeetingInput } from '../../infrastructure/dto/meeting.dto';

@Injectable()
export class MeetingService {
  private readonly logger = new Logger(MeetingService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly rabbitMq: RabbitMqService,
  ) {}

  async create(userId: string, input: CreateMeetingInput): Promise<MeetingResponse> {
    const meeting = await this.prisma.meeting.create({
      data: {
        title: input.title,
        description: input.description || null,
        hostId: userId,
        status: 'active',
        startedAt: new Date(),
        participants: {
          create: {
            userId,
            status: 'joined',
            joinedAt: new Date(),
            isAudioOn: true,
            isVideoOn: false,
          },
        },
      },
      include: {
        host: { select: { name: true } },
        _count: { select: { participants: true } },
      },
    });

    return this.toMeetingResponse(meeting);
  }

  async join(userId: string, meetingId: string, input: JoinMeetingInput): Promise<ParticipantResponse> {
    const meeting = await this.prisma.meeting.findUnique({
      where: { id: meetingId },
      select: { id: true, status: true },
    });

    if (!meeting) {
      throw new NotFoundError('Meeting', meetingId);
    }

    if (meeting.status === 'ended' || meeting.status === 'cancelled') {
      throw new ForbiddenError('Meeting has ended');
    }

    const existingParticipant = await this.prisma.participant.findUnique({
      where: { userId_meetingId: { userId, meetingId } },
    });

    if (existingParticipant) {
      if (existingParticipant.status === 'left') {
        await this.prisma.participant.update({
          where: { id: existingParticipant.id },
          data: { status: 'joined', joinedAt: new Date(), isAudioOn: true },
        });
      }
    } else {
      await this.prisma.participant.create({
        data: {
          userId,
          meetingId,
          status: 'joined',
          joinedAt: new Date(),
          isAudioOn: true,
          isVideoOn: false,
        },
      });
    }

    await this.prisma.languagePreference.upsert({
      where: { userId },
      update: {
        speakLanguage: input.speakLanguage || 'en',
        hearLanguage: input.hearLanguage || 'en',
      },
      create: {
        userId,
        speakLanguage: input.speakLanguage || 'en',
        hearLanguage: input.hearLanguage || 'en',
      },
    });

    const participant = await this.prisma.participant.findUnique({
      where: { userId_meetingId: { userId, meetingId } },
      include: {
        user: {
          select: { id: true, name: true, email: true, avatarUrl: true, languagePreferences: true },
        },
      },
    });

    return this.toParticipantResponse(participant!);
  }

  async leave(userId: string, meetingId: string): Promise<void> {
    const participant = await this.prisma.participant.findUnique({
      where: { userId_meetingId: { userId, meetingId } },
      include: { meeting: { select: { hostId: true } } },
    });

    if (!participant) {
      throw new NotFoundError('Participant');
    }

    await this.prisma.participant.update({
      where: { id: participant.id },
      data: { status: 'left', leftAt: new Date(), isAudioOn: false },
    });

    if (participant.meeting.hostId === userId) {
      await this.prisma.meeting.update({
        where: { id: meetingId },
        data: { status: 'ended', endedAt: new Date() },
      });
    }
  }

  async removeParticipant(hostId: string, meetingId: string, participantId: string): Promise<void> {
    const meeting = await this.prisma.meeting.findUnique({
      where: { id: meetingId },
      select: { hostId: true },
    });

    if (!meeting) {
      throw new NotFoundError('Meeting', meetingId);
    }

    if (meeting.hostId !== hostId) {
      throw new ForbiddenError('Only the host can remove participants');
    }

    const participant = await this.prisma.participant.findUnique({
      where: { id: participantId },
    });

    if (!participant || participant.meetingId !== meetingId) {
      throw new NotFoundError('Participant', participantId);
    }

    await this.prisma.participant.update({
      where: { id: participantId },
      data: { status: 'removed', leftAt: new Date(), isAudioOn: false },
    });
  }

  async getById(meetingId: string): Promise<MeetingResponse & { participants: ParticipantResponse[] }> {
    const meeting = await this.prisma.meeting.findUnique({
      where: { id: meetingId },
      include: {
        host: { select: { name: true } },
        participants: {
          include: {
            user: {
              select: { id: true, name: true, email: true, avatarUrl: true, languagePreferences: true },
            },
          },
          orderBy: { joinedAt: 'asc' },
        },
        _count: { select: { participants: true } },
      },
    });

    if (!meeting) {
      throw new NotFoundError('Meeting', meetingId);
    }

    return {
      ...this.toMeetingResponse(meeting),
      participants: meeting.participants.map((p) => this.toParticipantResponse(p)),
    };
  }

  async listForUser(userId: string): Promise<MeetingResponse[]> {
    const meetings = await this.prisma.meeting.findMany({
      where: {
        OR: [
          { hostId: userId },
          { participants: { some: { userId } } },
        ],
      },
      include: {
        host: { select: { name: true } },
        _count: { select: { participants: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    return meetings.map((m) => this.toMeetingResponse(m));
  }

  async endMeeting(userId: string, meetingId: string): Promise<MeetingResponse> {
    const meeting = await this.prisma.meeting.findUnique({
      where: { id: meetingId },
      include: {
        host: { select: { name: true } },
        _count: { select: { participants: true } },
      },
    });

    if (!meeting) {
      throw new NotFoundError('Meeting', meetingId);
    }

    if (meeting.hostId !== userId) {
      throw new ForbiddenError('Only the host can end the meeting');
    }

    const updated = await this.prisma.meeting.update({
      where: { id: meetingId },
      data: { status: 'ended', endedAt: new Date() },
      include: {
        host: { select: { name: true } },
        _count: { select: { participants: true } },
      },
    });

    await this.rabbitMq.assertQueue('ai.summary.generate', { durable: true });
    await this.rabbitMq.sendToQueue('ai.summary.generate', {
      meetingId,
      userId,
    });

    return this.toMeetingResponse(updated);
  }

  async updateParticipantAudio(userId: string, meetingId: string, isAudioOn: boolean): Promise<void> {
    const participant = await this.prisma.participant.findUnique({
      where: { userId_meetingId: { userId, meetingId } },
    });

    if (!participant) {
      throw new NotFoundError('Participant');
    }

    await this.prisma.participant.update({
      where: { id: participant.id },
      data: { isAudioOn },
    });
  }

  async getParticipants(meetingId: string): Promise<ParticipantResponse[]> {
    const participants = await this.prisma.participant.findMany({
      where: { meetingId },
      include: {
        user: {
          select: { id: true, name: true, email: true, avatarUrl: true, languagePreferences: true },
        },
      },
      orderBy: { joinedAt: 'asc' },
    });

    return participants.map((p) => this.toParticipantResponse(p));
  }

  private toMeetingResponse(meeting: {
    id: string;
    title: string;
    description: string | null;
    status: string;
    hostId: string;
    createdAt: Date;
    startedAt: Date | null;
    endedAt: Date | null;
    host: { name: string };
    _count: { participants: number };
  }): MeetingResponse {
    return {
      id: meeting.id,
      title: meeting.title,
      description: meeting.description,
      status: meeting.status,
      hostId: meeting.hostId,
      hostName: meeting.host.name,
      createdAt: meeting.createdAt,
      startedAt: meeting.startedAt,
      endedAt: meeting.endedAt,
      participantCount: meeting._count.participants,
    };
  }

  private toParticipantResponse(participant: {
    id: string;
    userId: string;
    status: string;
    isAudioOn: boolean;
    isVideoOn: boolean;
    joinedAt: Date | null;
    leftAt?: Date | null;
    user: {
      id: string;
      name: string;
      email: string;
      avatarUrl: string | null;
      languagePreferences: { speakLanguage: string; hearLanguage: string }[];
    };
  }): ParticipantResponse {
    const langPref = participant.user.languagePreferences?.[0] || { speakLanguage: 'en', hearLanguage: 'en' };
    return {
      id: participant.id,
      userId: participant.userId,
      name: participant.user.name,
      email: participant.user.email,
      avatarUrl: participant.user.avatarUrl,
      status: participant.status,
      isAudioOn: participant.isAudioOn,
      isVideoOn: participant.isVideoOn,
      joinedAt: participant.joinedAt,
      speakLanguage: langPref.speakLanguage,
      hearLanguage: langPref.hearLanguage,
    };
  }
}
