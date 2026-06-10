import { Injectable } from '@nestjs/common';
import { Server } from 'socket.io';
import { PrismaService } from '../../database/prisma/prisma.service';
import { NotFoundError } from '../../common/domain/errors';
import { ChatMessageResponse } from '../domain/chat.types';

@Injectable()
export class ChatService {
  constructor(private readonly prisma: PrismaService) {}

  async sendMessage(
    meetingId: string,
    userId: string,
    content: string,
    server?: Server,
  ): Promise<ChatMessageResponse> {
    const meeting = await this.prisma.meeting.findUnique({
      where: { id: meetingId },
      select: { id: true },
    });

    if (!meeting) {
      throw new NotFoundError('Meeting', meetingId);
    }

    const message = await this.prisma.chatMessage.create({
      data: {
        meetingId,
        userId,
        content,
      },
      include: {
        user: {
          select: { id: true, name: true, avatarUrl: true },
        },
      },
    });

    const response: ChatMessageResponse = {
      id: message.id,
      meetingId: message.meetingId,
      userId: message.userId,
      userName: message.user.name,
      avatarUrl: message.user.avatarUrl,
      content: message.content,
      createdAt: message.createdAt,
    };

    if (server) {
      server.to(meetingId).emit('new-message', response);
    }

    return response;
  }

  async getMessages(
    meetingId: string,
    page = 1,
    limit = 50,
  ): Promise<{ messages: ChatMessageResponse[]; total: number; page: number; limit: number }> {
    const meeting = await this.prisma.meeting.findUnique({
      where: { id: meetingId },
      select: { id: true },
    });

    if (!meeting) {
      throw new NotFoundError('Meeting', meetingId);
    }

    const skip = (page - 1) * limit;

    const [messages, total] = await Promise.all([
      this.prisma.chatMessage.findMany({
        where: { meetingId },
        include: {
          user: {
            select: { id: true, name: true, avatarUrl: true },
          },
        },
        orderBy: { createdAt: 'asc' },
        skip,
        take: limit,
      }),
      this.prisma.chatMessage.count({ where: { meetingId } }),
    ]);

    return {
      messages: messages.map((msg) => ({
        id: msg.id,
        meetingId: msg.meetingId,
        userId: msg.userId,
        userName: msg.user.name,
        avatarUrl: msg.user.avatarUrl,
        content: msg.content,
        createdAt: msg.createdAt,
      })),
      total,
      page,
      limit,
    };
  }
}
