'use client';

import { useEffect, useRef, useCallback } from 'react';
import { createSocket, joinRoom, leaveRoom, removeAllListeners } from '@/lib/socket';
import { useWebRTCStore } from '@/stores/webrtcStore';
import { useMeetingStore } from '@/stores/meetingStore';
import { useAuthStore } from '@/stores/authStore';
import { webrtcService } from '@/services/webrtc.service';
import {
  onUserJoined,
  onUserLeft,
  onSdpOffer,
  onSdpAnswer,
  onIceCandidate,
  onMuteChanged,
} from '@/lib/socket';

export function useWebRTC(meetingId: string) {
  const initialized = useRef(false);
  const { user, accessToken } = useAuthStore();
  const { addParticipant, removeParticipant, updateAudio } = useMeetingStore();
  const { addRemoteStream, removePeerConnection } = useWebRTCStore();
  const { initializeLocalStream, createPeerConnection, localStream, cleanup } = useWebRTCStore();

  const initWebRTC = useCallback(async () => {
    if (!user || !accessToken || initialized.current) return;
    initialized.current = true;

    const socket = createSocket(accessToken);
    (globalThis as any).__socket = socket;

    let stream = localStream;
    if (!stream) {
      try {
        stream = await initializeLocalStream();
      } catch (err) {
        console.error('Failed to get media stream:', err);
        return;
      }
    }

    joinRoom(meetingId);

    onUserJoined((data) => {
      addParticipant({
        id: data.userId,
        userId: data.user.id,
        meetingId,
        status: 'connected',
        isAudioOn: true,
        user: {
          id: data.user.id,
          name: data.user.name,
          email: '',
          avatarUrl: data.user.avatarUrl,
          role: 'participant',
        },
      });

      if (stream) {
        const pc = webrtcService.createPeerConnection(data.user.id, stream);
        webrtcService.createAndSendOffer(data.user.id);
      }
    });

    onUserLeft((data) => {
      removeParticipant(data.userId);
      webrtcService.cleanupPeer(data.userId);
      removePeerConnection(data.userId);
    });

    onSdpOffer(async (data) => {
      if (!stream) return;
      webrtcService.createPeerConnection(data.fromUserId, stream);
      await webrtcService.handleSDPOffer(data.fromUserId, data.sdp);
    });

    onSdpAnswer(async (data) => {
      await webrtcService.handleSDPAnswer(data.fromUserId, data.sdp);
    });

    onIceCandidate(async (data) => {
      await webrtcService.handleICECandidate(data.fromUserId, data.candidate);
    });

    onMuteChanged((data) => {
      updateAudio(data.userId, data.isAudioOn);
    });
  }, [meetingId, user, accessToken, localStream, initializeLocalStream, createPeerConnection, addParticipant, removeParticipant, updateAudio, removePeerConnection]);

  useEffect(() => {
    initWebRTC();

    return () => {
      initialized.current = false;
      leaveRoom(meetingId);
      removeAllListeners();
      webrtcService.cleanup();
      (globalThis as any).__socket = null;
    };
  }, [meetingId, initWebRTC]);
}
