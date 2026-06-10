'use client';

import { useRef, useEffect } from 'react';
import { MicOff } from 'lucide-react';
import type { Participant } from '@/types';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { getInitials } from '@/lib/utils';

interface ParticipantTileProps {
  participant: Participant;
  stream: MediaStream | null;
}

export function ParticipantTile({ participant, stream }: ParticipantTileProps) {
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    if (videoRef.current && stream) {
      videoRef.current.srcObject = stream;
    }
  }, [stream]);

  return (
    <div className="relative rounded-lg overflow-hidden bg-muted aspect-video group">
      {stream ? (
        <video
          ref={videoRef}
          autoPlay
          playsInline
          className="w-full h-full object-cover"
        />
      ) : (
        <div className="w-full h-full flex items-center justify-center">
          <Avatar className="h-16 w-16">
            <AvatarFallback className="text-lg">
              {getInitials(participant.user.name)}
            </AvatarFallback>
          </Avatar>
        </div>
      )}

      <div className="absolute bottom-2 left-2 flex items-center gap-1.5">
        <div className="bg-black/60 text-white text-xs px-2 py-0.5 rounded-full flex items-center gap-1">
          {!participant.isAudioOn && <MicOff className="h-3 w-3" />}
          <span>{participant.user.name}</span>
        </div>
      </div>
    </div>
  );
}
