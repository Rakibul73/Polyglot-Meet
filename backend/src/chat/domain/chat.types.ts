export interface SendMessageDto {
  content: string;
}

export interface ChatMessageResponse {
  id: string;
  meetingId: string;
  userId: string;
  userName: string;
  avatarUrl: string | null;
  content: string;
  createdAt: Date;
}
