export interface User {
  id: string;
  email: string;
  name: string;
  avatarUrl?: string;
  role: UserRole;
}

export type UserRole = 'admin' | 'host' | 'participant';

export interface Meeting {
  id: string;
  title: string;
  description?: string;
  status: MeetingStatus;
  hostId: string;
  host: User;
  createdAt: string;
  startedAt?: string;
  endedAt?: string;
  participants: Participant[];
}

export type MeetingStatus = 'scheduled' | 'active' | 'ended' | 'cancelled';

export interface Participant {
  id: string;
  userId: string;
  meetingId: string;
  status: string;
  isAudioOn: boolean;
  user: User;
}

export interface LanguagePreference {
  speakLanguage: string;
  hearLanguage: string;
}

export interface ChatMessage {
  id: string;
  meetingId: string;
  userId: string;
  content: string;
  createdAt: string;
  user: User;
}

export interface Transcript {
  id: string;
  originalText: string;
  detectedLang: string;
  createdAt: string;
  user: User;
  translations: Translation[];
}

export interface Translation {
  id: string;
  targetLang: string;
  translatedText: string;
}

export interface Summary {
  summary: string;
  keyDecisions: string[];
  actionItems: { description: string; assigneeId?: string }[];
  risks: string[];
  followUps: string[];
}

export interface AuthResponse {
  accessToken: string;
  refreshToken: string;
  user: User;
}

export interface ApiResponse<T> {
  success: boolean;
  data: T;
  error?: string;
}

export const LANGUAGES = [
  { code: 'en', name: 'English', flag: '🇬🇧' },
  { code: 'es', name: 'Spanish', flag: '🇪🇸' },
  { code: 'fr', name: 'French', flag: '🇫🇷' },
  { code: 'de', name: 'German', flag: '🇩🇪' },
  { code: 'it', name: 'Italian', flag: '🇮🇹' },
  { code: 'pt', name: 'Portuguese', flag: '🇵🇹' },
  { code: 'ru', name: 'Russian', flag: '🇷🇺' },
  { code: 'zh', name: 'Chinese', flag: '🇨🇳' },
  { code: 'ja', name: 'Japanese', flag: '🇯🇵' },
  { code: 'ko', name: 'Korean', flag: '🇰🇷' },
  { code: 'ar', name: 'Arabic', flag: '🇸🇦' },
  { code: 'hi', name: 'Hindi', flag: '🇮🇳' },
  { code: 'bn', name: 'Bengali', flag: '🇧🇩' },
  { code: 'ur', name: 'Urdu', flag: '🇵🇰' },
  { code: 'tr', name: 'Turkish', flag: '🇹🇷' },
  { code: 'nl', name: 'Dutch', flag: '🇳🇱' },
  { code: 'pl', name: 'Polish', flag: '🇵🇱' },
  { code: 'vi', name: 'Vietnamese', flag: '🇻🇳' },
  { code: 'th', name: 'Thai', flag: '🇹🇭' },
] as const;
