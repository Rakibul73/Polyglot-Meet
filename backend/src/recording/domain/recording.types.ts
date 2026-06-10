export interface StartRecordingDto {
  userId: string;
}

export interface StopRecordingDto {
  userId: string;
  duration?: number;
  size?: number;
}

export interface RecordingResponse {
  id: string;
  meetingId: string;
  userId: string | null;
  fileUrl: string;
  duration: number | null;
  size: number | null;
  status: string;
  createdAt: Date;
}
