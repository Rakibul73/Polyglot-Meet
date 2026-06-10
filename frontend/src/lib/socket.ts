import { io, Socket } from 'socket.io-client';

const WS_URL = process.env.NEXT_PUBLIC_WS_URL || 'http://localhost:4000';

let socket: Socket | null = null;

export function createSocket(token?: string): Socket {
  if (socket?.connected) return socket;

  socket = io(`${WS_URL}/ws/meeting`, {
    auth: { token },
    transports: ['websocket', 'polling'],
    reconnection: true,
    reconnectionAttempts: 10,
    reconnectionDelay: 1000,
    reconnectionDelayMax: 5000,
  });

  socket.on('connect_error', (err) => {
    console.error('Socket connection error:', err.message);
  });

  return socket;
}

export function getSocket(): Socket | null {
  return socket;
}

export function disconnectSocket(): void {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
}

export function joinRoom(meetingId: string): void {
  socket?.emit('meeting:join', { meetingId });
}

export function leaveRoom(meetingId: string): void {
  socket?.emit('meeting:leave', { meetingId });
}

export function sendSignal(toUserId: string, signal: unknown): void {
  socket?.emit('signal:send', { toUserId, signal });
}

export function sendSdpOffer(toUserId: string, sdp: string): void {
  socket?.emit('sdp:offer', { toUserId, sdp });
}

export function sendSdpAnswer(toUserId: string, sdp: string): void {
  socket?.emit('sdp:answer', { toUserId, sdp });
}

export function sendIceCandidate(toUserId: string, candidate: RTCIceCandidateInit): void {
  socket?.emit('ice:candidate', { toUserId, candidate });
}

export function onUserJoined(callback: (data: { userId: string; user: { id: string; name: string; avatarUrl?: string } }) => void): void {
  socket?.on('user:joined', callback);
}

export function onUserLeft(callback: (data: { userId: string }) => void): void {
  socket?.on('user:left', callback);
}

export function onSignal(callback: (data: { fromUserId: string; signal: unknown }) => void): void {
  socket?.on('signal:receive', callback);
}

export function onSdpOffer(callback: (data: { fromUserId: string; sdp: string }) => void): void {
  socket?.on('sdp:offer', callback);
}

export function onSdpAnswer(callback: (data: { fromUserId: string; sdp: string }) => void): void {
  socket?.on('sdp:answer', callback);
}

export function onIceCandidate(callback: (data: { fromUserId: string; candidate: RTCIceCandidateInit }) => void): void {
  socket?.on('ice:candidate', callback);
}

export function onMuteChanged(callback: (data: { userId: string; isAudioOn: boolean }) => void): void {
  socket?.on('user:mute-changed', callback);
}

export function removeAllListeners(): void {
  socket?.removeAllListeners();
}
