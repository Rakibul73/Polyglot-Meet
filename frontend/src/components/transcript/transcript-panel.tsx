'use client';

import { useState, useEffect, useRef } from 'react';
import { X, Search, Languages } from 'lucide-react';
import { createSocket, getSocket } from '@/lib/socket';
import { useAuthStore } from '@/stores/authStore';
import { useTranslationStore } from '@/stores/translationStore';
import type { Transcript } from '@/types';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { Badge } from '@/components/ui/badge';
import { format } from 'date-fns';

interface TranscriptPanelProps {
  meetingId: string;
  onClose: () => void;
  onSearch: () => void;
}

export function TranscriptPanel({ meetingId, onClose, onSearch }: TranscriptPanelProps) {
  const { accessToken } = useAuthStore();
  const { transcripts, languagePreference } = useTranslationStore();
  const [showTranslation, setShowTranslation] = useState(true);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const socket = getSocket() || createSocket(accessToken || undefined);

    socket.on('transcript:new', (transcript: Transcript) => {
      useTranslationStore.getState().addTranscript(transcript);
    });

    return () => {
      socket.off('transcript:new');
    };
  }, [meetingId, accessToken]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [transcripts]);

  return (
    <div className="flex flex-col h-full border-l bg-background w-80">
      <div className="flex items-center justify-between px-4 py-3 border-b">
        <h3 className="font-semibold text-sm">Live Transcript</h3>
        <div className="flex items-center gap-1">
          <Button variant="ghost" size="icon" onClick={onSearch}>
            <Search className="h-4 w-4" />
          </Button>
          <Button variant="ghost" size="icon" onClick={onClose}>
            <X className="h-4 w-4" />
          </Button>
        </div>
      </div>

      <div className="px-4 py-2 border-b flex items-center justify-between">
        <span className="text-xs text-muted-foreground">
          Translating to {languagePreference.hearLanguage.toUpperCase()}
        </span>
        <Button
          variant={showTranslation ? 'default' : 'outline'}
          size="sm"
          className="h-7 text-xs"
          onClick={() => setShowTranslation(!showTranslation)}
        >
          <Languages className="h-3 w-3 mr-1" />
          {showTranslation ? 'Original' : 'Translated'}
        </Button>
      </div>

      <ScrollArea className="flex-1 p-4" ref={scrollRef}>
        {transcripts.length === 0 ? (
          <div className="flex items-center justify-center h-full text-sm text-muted-foreground">
            Waiting for speech...
          </div>
        ) : (
          <div className="space-y-3">
            {transcripts.map((t) => (
              <div key={t.id} className="text-sm">
                <div className="flex items-center gap-2 mb-0.5">
                  <span className="font-medium text-xs">{t.user.name}</span>
                  <span className="text-[10px] text-muted-foreground">
                    {format(new Date(t.createdAt), 'HH:mm:ss')}
                  </span>
                  <Badge variant="outline" className="text-[9px] h-4 px-1">
                    {t.detectedLang}
                  </Badge>
                </div>
                <p className="text-sm">{t.originalText}</p>
                {showTranslation && t.translations.length > 0 && (
                  <p className="text-sm text-muted-foreground mt-0.5 italic">
                    {t.translations.find((tr) => tr.targetLang === languagePreference.hearLanguage)
                      ?.translatedText || t.translations[0]?.translatedText}
                  </p>
                )}
                <Separator className="mt-2" />
              </div>
            ))}
          </div>
        )}
      </ScrollArea>
    </div>
  );
}
