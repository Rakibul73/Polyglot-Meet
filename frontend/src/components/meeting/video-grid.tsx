'use client';

import { useRef, useEffect } from 'react';
import { useWebRTCStore } from '@/stores/webrtcStore';
import { useMeetingStore } from '@/stores/meetingStore';
import { useAuthStore } from '@/stores/authStore';
import { ParticipantTile } from './participant-tile';

export function VideoGrid() {
  const { localStream, remoteStreams } = useWebRTCStore();
  const { participants } = useMeetingStore();
  const { user } = useAuthStore();
  const localVideoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    if (localVideoRef.current && localStream) {
      localVideoRef.current.srcObject = localStream;
    }
  }, [localStream]);

  const participantCount = participants.length + 1;
  const gridCols =
    participantCount <= 2 ? 'grid-cols-1 md:grid-cols-2' :
    participantCount <= 4 ? 'grid-cols-2' :
    participantCount <= 6 ? 'grid-cols-2 md:grid-cols-3' :
    'grid-cols-3 md:grid-cols-4';

  return (
    <div className="flex-1 p-4">
      <div className={`grid ${gridCols} gap-3 h-full`}>
        {localStream && (
          <div className="relative rounded-lg overflow-hidden bg-muted aspect-video">
            <video
              ref={localVideoRef}
              autoPlay
              playsInline
              muted
              className="w-full h-full object-cover"
            />
            <div className="absolute bottom-2 left-2 flex items-center gap-1.5">
              <div className="bg-black/60 text-white text-xs px-2 py-0.5 rounded-full">
                You
              </div>
            </div>
          </div>
        )}

        {participants.map((participant) => (
          <ParticipantTile
            key={participant.id}
            participant={participant}
            stream={remoteStreams.get(participant.userId) || null}
          />
        ))}

        {participants.length === 0 && localStream && (
          <div className="col-span-full flex items-center justify-center text-muted-foreground">
            <p>Waiting for others to join...</p>
          </div>
        )}
      </div>
    </div>
  );
}
