export interface CreateMeetingDto {
  title: string;
  description?: string;
}

export interface JoinMeetingDto {
  speakLanguage?: string;
  hearLanguage?: string;
}

export interface UpdateMeetingDto {
  title?: string;
  description?: string;
}

export interface MeetingResponse {
  id: string;
  title: string;
  description: string | null;
  status: string;
  hostId: string;
  hostName: string;
  createdAt: Date;
  startedAt: Date | null;
  endedAt: Date | null;
  participantCount: number;
}

export interface ParticipantResponse {
  id: string;
  userId: string;
  name: string;
  email: string;
  avatarUrl: string | null;
  status: string;
  isAudioOn: boolean;
  isVideoOn: boolean;
  joinedAt: Date | null;
  speakLanguage: string;
  hearLanguage: string;
}
