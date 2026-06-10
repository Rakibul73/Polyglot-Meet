import { create } from 'zustand';

export const ICE_SERVERS: RTCIceServer[] = [
  { urls: 'stun:stun.l.google.com:19302' },
  { urls: 'stun:stun1.l.google.com:19302' },
  { urls: 'stun:stun2.l.google.com:19302' },
  { urls: 'stun:stun3.l.google.com:19302' },
  { urls: 'stun:stun4.l.google.com:19302' },
];

interface WebRTCState {
  localStream: MediaStream | null;
  remoteStreams: Map<string, MediaStream>;
  peerConnections: Map<string, RTCPeerConnection>;
  initializeLocalStream: () => Promise<MediaStream>;
  createPeerConnection: (userId: string, stream: MediaStream) => RTCPeerConnection;
  addIceCandidate: (userId: string, candidate: RTCIceCandidateInit) => Promise<void>;
  setRemoteDescription: (userId: string, sdp: string, type: 'offer' | 'answer') => Promise<void>;
  toggleMute: () => Promise<boolean>;
  addRemoteStream: (userId: string, stream: MediaStream) => void;
  removePeerConnection: (userId: string) => void;
  cleanup: () => void;
}

export const useWebRTCStore = create<WebRTCState>((set, get) => ({
  localStream: null,
  remoteStreams: new Map(),
  peerConnections: new Map(),

  initializeLocalStream: async () => {
    const stream = await navigator.mediaDevices.getUserMedia({
      video: true,
      audio: { echoCancellation: true, noiseSuppression: true },
    });
    set({ localStream: stream });
    return stream;
  },

  createPeerConnection: (userId: string, stream: MediaStream) => {
    const pc = new RTCPeerConnection({ iceServers: ICE_SERVERS });

    stream.getTracks().forEach((track) => {
      if (stream.getTracks().some((t) => t.kind === track.kind)) {
        pc.addTrack(track, stream);
      }
    });

    pc.onicecandidate = (event) => {
      if (event.candidate) {
        const socket = (globalThis as any).__socket;
        if (socket) {
          socket.emit('ice:candidate', { toUserId: userId, candidate: event.candidate.toJSON() });
        }
      }
    };

    pc.ontrack = (event) => {
      const remoteStream = event.streams[0];
      if (remoteStream) {
        get().addRemoteStream(userId, remoteStream);
      }
    };

    pc.oniceconnectionstatechange = () => {
      if (
        pc.iceConnectionState === 'disconnected' ||
        pc.iceConnectionState === 'failed'
      ) {
        get().removePeerConnection(userId);
      }
    };

    const peerConnections = new Map(get().peerConnections);
    peerConnections.set(userId, pc);
    set({ peerConnections });

    return pc;
  },

  addIceCandidate: async (userId: string, candidate: RTCIceCandidateInit) => {
    const pc = get().peerConnections.get(userId);
    if (pc) {
      try {
        await pc.addIceCandidate(new RTCIceCandidate(candidate));
      } catch (err) {
        console.error('Error adding ICE candidate:', err);
      }
    }
  },

  setRemoteDescription: async (userId: string, sdp: string, type: 'offer' | 'answer') => {
    const pc = get().peerConnections.get(userId);
    if (pc) {
      try {
        await pc.setRemoteDescription({ type, sdp });
        if (type === 'offer') {
          const answer = await pc.createAnswer();
          await pc.setLocalDescription(answer);
          const socket = (globalThis as any).__socket;
          if (socket) {
            socket.emit('sdp:answer', { toUserId: userId, sdp: answer.sdp });
          }
        }
      } catch (err) {
        console.error('Error setting remote description:', err);
      }
    }
  },

  toggleMute: async () => {
    const { localStream } = get();
    if (!localStream) return false;
    const audioTrack = localStream.getAudioTracks()[0];
    if (audioTrack) {
      audioTrack.enabled = !audioTrack.enabled;
      return audioTrack.enabled;
    }
    return false;
  },

  addRemoteStream: (userId: string, stream: MediaStream) => {
    const remoteStreams = new Map(get().remoteStreams);
    remoteStreams.set(userId, stream);
    set({ remoteStreams });
  },

  removePeerConnection: (userId: string) => {
    const pc = get().peerConnections.get(userId);
    if (pc) {
      pc.close();
    }
    const peerConnections = new Map(get().peerConnections);
    peerConnections.delete(userId);
    const remoteStreams = new Map(get().remoteStreams);
    remoteStreams.delete(userId);
    set({ peerConnections, remoteStreams });
  },

  cleanup: () => {
    const { localStream, peerConnections } = get();
    peerConnections.forEach((pc) => pc.close());
    if (localStream) {
      localStream.getTracks().forEach((track) => track.stop());
    }
    set({
      localStream: null,
      remoteStreams: new Map(),
      peerConnections: new Map(),
    });
  },
}));
