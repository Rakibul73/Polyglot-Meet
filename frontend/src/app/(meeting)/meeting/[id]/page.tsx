'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useAuth } from '@/hooks/useAuth';
import { useMeetingStore } from '@/stores/meetingStore';
import { useTranslationStore } from '@/stores/translationStore';
import { useWebRTC } from '@/hooks/useWebRTC';
import { meetingService } from '@/services/meeting.service';
import { VideoGrid } from '@/components/meeting/video-grid';
import { MeetingControls } from '@/components/meeting/meeting-controls';
import { LanguageSelector } from '@/components/meeting/language-selector';
import { ChatPanel } from '@/components/chat/chat-panel';
import { TranscriptPanel } from '@/components/transcript/transcript-panel';
import { SummaryPanel } from '@/components/meeting/summary-panel';
import { Separator } from '@/components/ui/separator';
import { Skeleton } from '@/components/ui/skeleton';
import { toast } from 'sonner';

type ActivePanel = 'chat' | 'transcript' | 'summary' | null;

export default function MeetingPage() {
  const params = useParams();
  const router = useRouter();
  const { isLoading: authLoading } = useAuth(true);
  const { currentMeeting, setMeeting } = useMeetingStore();
  const { languagePreference } = useTranslationStore();
  const [activePanel, setActivePanel] = useState<ActivePanel>(null);
  const [meetingLoading, setMeetingLoading] = useState(true);

  const meetingId = params.id as string;

  useEffect(() => {
    if (authLoading) return;
    loadMeeting();
  }, [authLoading, meetingId]);

  const loadMeeting = async () => {
    try {
      const meeting = await meetingService.getById(meetingId);
      setMeeting(meeting);
    } catch (err: any) {
      toast.error(err.message || 'Failed to load meeting');
      router.push('/dashboard');
      return;
    } finally {
      setMeetingLoading(false);
    }
  };

  useWebRTC(meetingId);

  const handleLeave = async () => {
    try {
      await meetingService.leave(meetingId);
    } catch {
      // best effort
    }
    router.push('/dashboard');
  };

  if (authLoading || meetingLoading) {
    return (
      <div className="h-screen flex items-center justify-center bg-black">
        <div className="space-y-4 text-center">
          <Skeleton className="h-8 w-48 mx-auto bg-white/10" />
          <Skeleton className="h-4 w-64 mx-auto bg-white/10" />
        </div>
      </div>
    );
  }

  if (!currentMeeting) {
    return (
      <div className="h-screen flex items-center justify-center bg-black text-white/60">
        Meeting not found
      </div>
    );
  }

  return (
    <div className="h-screen flex flex-col bg-black">
      <div className="flex-1 flex">
        <div className="flex-1 flex flex-col min-w-0">
          <div className="flex-1 relative">
            <VideoGrid />
          </div>

          <div className="flex items-center justify-between px-4 py-3 bg-zinc-900 border-t border-zinc-800">
            <div className="flex items-center gap-2">
              <LanguageSelector />
            </div>
            <MeetingControls
              activePanel={activePanel}
              onTogglePanel={setActivePanel}
              onLeave={handleLeave}
            />
          </div>
        </div>

        {activePanel && (
          <>
            <Separator orientation="vertical" className="h-auto" />
            <div className="w-80 bg-black border-l border-zinc-800">
              {activePanel === 'chat' && <ChatPanel meetingId={meetingId} onClose={() => setActivePanel(null)} />}
              {activePanel === 'transcript' && <TranscriptPanel meetingId={meetingId} onClose={() => setActivePanel(null)} onSearch={() => {}} />}
              {activePanel === 'summary' && <SummaryPanel meetingId={meetingId} />}
            </div>
          </>
        )}
      </div>

      <div className="h-1 bg-gradient-to-r from-primary/50 via-primary to-primary/50" />
    </div>
  );
}
