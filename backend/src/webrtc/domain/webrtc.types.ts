export interface SignalData {
  type: 'sdp-offer' | 'sdp-answer' | 'ice-candidate' | 'signal';
  to: string;
  from?: string;
  sdp?: string;
  candidate?: string;
  signal?: unknown;
}

export interface SdpData {
  to: string;
  sdp: string;
}

export interface IceCandidateData {
  to: string;
  candidate: string;
}

export interface RoomState {
  participants: Map<string, ParticipantState>;
}

export interface ParticipantState {
  userId: string;
  socketId: string;
  isAudioOn: boolean;
  isVideoOn: boolean;
  joinedAt: Date;
}

export interface MuteToggleData {
  meetingId: string;
  isMuted: boolean;
}

export interface JoinRoomData {
  meetingId: string;
  userId: string;
}

export interface LeaveRoomData {
  meetingId: string;
}
