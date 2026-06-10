import { Injectable } from '@nestjs/common';
import { ParticipantState } from '../domain/webrtc.types';

@Injectable()
export class WebRtcService {
  private readonly rooms: Map<string, Map<string, ParticipantState>> = new Map();

  addParticipant(roomId: string, socketId: string, userId: string): ParticipantState {
    if (!this.rooms.has(roomId)) {
      this.rooms.set(roomId, new Map());
    }

    const state: ParticipantState = {
      userId,
      socketId,
      isAudioOn: true,
      isVideoOn: false,
      joinedAt: new Date(),
    };

    this.rooms.get(roomId)!.set(socketId, state);
    return state;
  }

  removeParticipant(roomId: string, socketId: string): { userId: string } | null {
    const room = this.rooms.get(roomId);
    if (!room) {
      return null;
    }

    const participant = room.get(socketId);
    room.delete(socketId);

    if (room.size === 0) {
      this.rooms.delete(roomId);
    }

    return participant ? { userId: participant.userId } : null;
  }

  getParticipants(roomId: string): ParticipantState[] {
    const room = this.rooms.get(roomId);
    if (!room) {
      return [];
    }
    return Array.from(room.values());
  }

  getParticipantBySocketId(roomId: string, socketId: string): ParticipantState | undefined {
    const room = this.rooms.get(roomId);
    return room?.get(socketId);
  }

  isRoomEmpty(roomId: string): boolean {
    const room = this.rooms.get(roomId);
    return !room || room.size === 0;
  }

  removeFromAllRooms(socketId: string): Array<{ roomId: string; userId: string }> {
    const removals: Array<{ roomId: string; userId: string }> = [];

    for (const [roomId, room] of this.rooms.entries()) {
      const participant = room.get(socketId);
      if (participant) {
        room.delete(socketId);
        removals.push({ roomId, userId: participant.userId });

        if (room.size === 0) {
          this.rooms.delete(roomId);
        }
      }
    }

    return removals;
  }

  updateParticipantAudio(roomId: string, socketId: string, isAudioOn: boolean): void {
    const room = this.rooms.get(roomId);
    if (room) {
      const participant = room.get(socketId);
      if (participant) {
        participant.isAudioOn = isAudioOn;
      }
    }
  }
}
