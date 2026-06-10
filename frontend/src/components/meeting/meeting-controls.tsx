'use client';

import { Mic, MicOff, PhoneOff, MessageSquare, FileText, ListChecks } from 'lucide-react';
import { useMeetingStore } from '@/stores/meetingStore';
import { useWebRTCStore } from '@/stores/webrtcStore';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@radix-ui/react-tooltip';

type ActivePanel = 'chat' | 'transcript' | 'summary' | null;

interface MeetingControlsProps {
  activePanel: ActivePanel;
  onTogglePanel: (panel: ActivePanel) => void;
  onLeave: () => void;
}

export function MeetingControls({
  activePanel,
  onTogglePanel,
  onLeave,
}: MeetingControlsProps) {
  const { isAudioMuted, setAudioMuted } = useMeetingStore();
  const { toggleMute } = useWebRTCStore();

  const handleToggleMute = async () => {
    const enabled = await toggleMute();
    setAudioMuted(!enabled);
  };

  const isActive = (panel: ActivePanel) => activePanel === panel;
  const toggle = (panel: ActivePanel) => onTogglePanel(isActive(panel) ? null : panel);

  return (
    <TooltipProvider>
      <div className="flex items-center justify-center gap-2 py-3 px-4">
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant={isAudioMuted ? 'destructive' : 'secondary'}
              size="icon"
              onClick={handleToggleMute}
              className="h-10 w-10 rounded-full"
            >
              {isAudioMuted ? <MicOff className="h-5 w-5" /> : <Mic className="h-5 w-5" />}
            </Button>
          </TooltipTrigger>
          <TooltipContent side="top">
            <p>{isAudioMuted ? 'Unmute' : 'Mute'}</p>
          </TooltipContent>
        </Tooltip>

        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant={isActive('chat') ? 'default' : 'secondary'}
              size="icon"
              onClick={() => toggle('chat')}
              className="h-10 w-10 rounded-full"
            >
              <MessageSquare className="h-5 w-5" />
            </Button>
          </TooltipTrigger>
          <TooltipContent side="top">
            <p>Chat</p>
          </TooltipContent>
        </Tooltip>

        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant={isActive('transcript') ? 'default' : 'secondary'}
              size="icon"
              onClick={() => toggle('transcript')}
              className="h-10 w-10 rounded-full"
            >
              <FileText className="h-5 w-5" />
            </Button>
          </TooltipTrigger>
          <TooltipContent side="top">
            <p>Transcript</p>
          </TooltipContent>
        </Tooltip>

        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant={isActive('summary') ? 'default' : 'secondary'}
              size="icon"
              onClick={() => toggle('summary')}
              className="h-10 w-10 rounded-full"
            >
              <ListChecks className="h-5 w-5" />
            </Button>
          </TooltipTrigger>
          <TooltipContent side="top">
            <p>Summary</p>
          </TooltipContent>
        </Tooltip>

        <div className="w-px h-8 bg-zinc-700 mx-2" />

        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant="destructive"
              size="icon"
              onClick={onLeave}
              className="h-10 w-10 rounded-full"
            >
              <PhoneOff className="h-5 w-5" />
            </Button>
          </TooltipTrigger>
          <TooltipContent side="top">
            <p>Leave meeting</p>
          </TooltipContent>
        </Tooltip>
      </div>
    </TooltipProvider>
  );
}
