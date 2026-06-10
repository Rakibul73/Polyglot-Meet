import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  OnGatewayConnection,
  OnGatewayDisconnect,
  ConnectedSocket,
  MessageBody,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { Logger } from '@nestjs/common';
import { WebRtcService } from '../../application/webrtc.service';
import { ParticipantState } from '../../domain/webrtc.types';

@WebSocketGateway({
  namespace: '/ws/meeting',
  cors: {
    origin: '*',
    credentials: true,
  },
})
export class WebRtcGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server;

  private readonly logger = new Logger(WebRtcGateway.name);

  constructor(private readonly webrtcService: WebRtcService) {}

  handleConnection(client: Socket): void {
    this.logger.log(`Client connected: ${client.id}`);
  }

  handleDisconnect(client: Socket): void {
    this.logger.log(`Client disconnected: ${client.id}`);

    const removals = this.webrtcService.removeFromAllRooms(client.id);

    for (const { roomId, userId } of removals) {
      this.server.to(roomId).emit('user-left', { userId, socketId: client.id });

      const participants = this.webrtcService.getParticipants(roomId);
      if (participants.length > 0) {
        this.server.to(roomId).emit('room-participants', {
          participants: participants.map((p) => ({
            userId: p.userId,
            socketId: p.socketId,
            isAudioOn: p.isAudioOn,
          })),
        });
      }
    }
  }

  @SubscribeMessage('join-room')
  handleJoinRoom(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { meetingId: string; userId: string },
  ): void {
    const { meetingId, userId } = data;

    if (!meetingId || !userId) {
      client.emit('error', { message: 'meetingId and userId are required' });
      return;
    }

    client.join(meetingId);

    const participant = this.webrtcService.addParticipant(meetingId, client.id, userId);

    client.to(meetingId).emit('user-joined', {
      userId,
      socketId: client.id,
    });

    const participants = this.webrtcService.getParticipants(meetingId);
    client.emit('room-participants', {
      participants: participants.map((p: ParticipantState) => ({
        userId: p.userId,
        socketId: p.socketId,
        isAudioOn: p.isAudioOn,
      })),
    });

    this.logger.log(`User ${userId} joined room ${meetingId} (socket: ${client.id})`);
  }

  @SubscribeMessage('leave-room')
  handleLeaveRoom(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { meetingId: string },
  ): void {
    const { meetingId } = data;

    if (!meetingId) {
      return;
    }

    const removed = this.webrtcService.removeParticipant(meetingId, client.id);

    if (removed) {
      client.to(meetingId).emit('user-left', {
        userId: removed.userId,
        socketId: client.id,
      });
    }

    client.leave(meetingId);
    this.logger.log(`Socket ${client.id} left room ${meetingId}`);
  }

  @SubscribeMessage('signal')
  handleSignal(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { to: string; signal: unknown },
  ): void {
    const { to, signal } = data;
    if (to && signal) {
      client.to(to).emit('signal', { from: client.id, signal });
    }
  }

  @SubscribeMessage('sdp-offer')
  handleSdpOffer(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { to: string; sdp: string },
  ): void {
    const { to, sdp } = data;
    if (to && sdp) {
      client.to(to).emit('sdp-offer', { from: client.id, sdp });
    }
  }

  @SubscribeMessage('sdp-answer')
  handleSdpAnswer(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { to: string; sdp: string },
  ): void {
    const { to, sdp } = data;
    if (to && sdp) {
      client.to(to).emit('sdp-answer', { from: client.id, sdp });
    }
  }

  @SubscribeMessage('ice-candidate')
  handleIceCandidate(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { to: string; candidate: string },
  ): void {
    const { to, candidate } = data;
    if (to && candidate) {
      client.to(to).emit('ice-candidate', { from: client.id, candidate });
    }
  }

  @SubscribeMessage('mute-toggle')
  handleMuteToggle(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { meetingId: string; isMuted: boolean },
  ): void {
    const { meetingId, isMuted } = data;
    if (!meetingId) {
      return;
    }

    this.webrtcService.updateParticipantAudio(meetingId, client.id, !isMuted);

    const participant = this.webrtcService.getParticipantBySocketId(meetingId, client.id);
    if (participant) {
      client.to(meetingId).emit('mute-changed', {
        userId: participant.userId,
        isMuted,
        socketId: client.id,
      });
    }
  }
}
