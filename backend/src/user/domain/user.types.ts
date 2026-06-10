export interface UserProfile {
  id: string;
  email: string;
  name: string;
  avatarUrl: string | null;
  role: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
  languagePreferences: LanguagePreferenceDto[];
}

export interface LanguagePreferenceDto {
  speakLanguage: string;
  hearLanguage: string;
}

export interface UpdateLanguageInput {
  speakLanguage?: string;
  hearLanguage?: string;
}
