'use client';

import { useTranslationStore } from '@/stores/translationStore';
import { meetingService } from '@/services/meeting.service';
import { LANGUAGES } from '@/types';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useMeetingStore } from '@/stores/meetingStore';
import { toast } from 'sonner';

interface LanguageSelectorProps {
  onClose?: () => void;
}

export function LanguageSelector({ onClose }: LanguageSelectorProps) {
  const { languagePreference, setLanguagePreference } = useTranslationStore();
  const { currentMeeting } = useMeetingStore();

  const handleSpeakChange = async (value: string) => {
    const newPref = { ...languagePreference, speakLanguage: value };
    setLanguagePreference(newPref);
    if (currentMeeting) {
      try {
        await meetingService.saveLanguagePreference(
          currentMeeting.id,
          newPref.speakLanguage,
          newPref.hearLanguage,
        );
      } catch {
        toast.error('Failed to save language preference');
      }
    }
  };

  const handleHearChange = async (value: string) => {
    const newPref = { ...languagePreference, hearLanguage: value };
    setLanguagePreference(newPref);
    if (currentMeeting) {
      try {
        await meetingService.saveLanguagePreference(
          currentMeeting.id,
          newPref.speakLanguage,
          newPref.hearLanguage,
        );
      } catch {
        toast.error('Failed to save language preference');
      }
    }
  };

  return (
    <div className="space-y-4 p-4">
      <div className="space-y-2">
        <Label>I speak</Label>
        <Select value={languagePreference.speakLanguage} onValueChange={handleSpeakChange}>
          <SelectTrigger>
            <SelectValue placeholder="Select language" />
          </SelectTrigger>
          <SelectContent>
            {LANGUAGES.map((lang) => (
              <SelectItem key={lang.code} value={lang.code}>
                <span className="flex items-center gap-2">
                  <span>{lang.flag}</span>
                  <span>{lang.name}</span>
                </span>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-2">
        <Label>I want to hear</Label>
        <Select value={languagePreference.hearLanguage} onValueChange={handleHearChange}>
          <SelectTrigger>
            <SelectValue placeholder="Select language" />
          </SelectTrigger>
          <SelectContent>
            {LANGUAGES.map((lang) => (
              <SelectItem key={lang.code} value={lang.code}>
                <span className="flex items-center gap-2">
                  <span>{lang.flag}</span>
                  <span>{lang.name}</span>
                </span>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    </div>
  );
}
