import { create } from 'zustand';
import type { LanguagePreference, Transcript, Translation } from '@/types';

interface TranslationState {
  languagePreference: LanguagePreference;
  transcripts: Transcript[];
  translations: Map<string, Translation[]>;
  setLanguagePreference: (pref: LanguagePreference) => void;
  addTranscript: (transcript: Transcript) => void;
  addTranslation: (transcriptId: string, translation: Translation) => void;
  clearTranscripts: () => void;
}

export const useTranslationStore = create<TranslationState>((set, get) => ({
  languagePreference: { speakLanguage: 'en', hearLanguage: 'en' },
  transcripts: [],
  translations: new Map(),

  setLanguagePreference: (pref) => set({ languagePreference: pref }),

  addTranscript: (transcript) =>
    set((state) => ({
      transcripts: [...state.transcripts, transcript],
    })),

  addTranslation: (transcriptId, translation) => {
    const translations = new Map(get().translations);
    const existing = translations.get(transcriptId) || [];
    translations.set(transcriptId, [...existing, translation]);
    set({ translations });
  },

  clearTranscripts: () => set({ transcripts: [], translations: new Map() }),
}));
