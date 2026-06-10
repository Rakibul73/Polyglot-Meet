export interface SaveTranscriptDto {
  originalText: string;
  detectedLang: string;
}

export interface TranscriptResponse {
  id: string;
  meetingId: string;
  userId: string;
  userName: string;
  originalText: string;
  detectedLang: string;
  type: string;
  createdAt: Date;
  translations: TranslationResponse[];
}

export interface TranslationResponse {
  id: string;
  targetLang: string;
  translatedText: string;
  createdAt: Date;
}
