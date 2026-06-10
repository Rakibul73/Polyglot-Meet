import { getSocket } from '@/lib/socket';

export const ICE_SERVERS: RTCIceServer[] = [
  { urls: 'stun:stun.l.google.com:19302' },
  { urls: 'stun:stun1.l.google.com:19302' },
  { urls: 'stun:stun2.l.google.com:19302' },
  { urls: 'stun:stun3.l.google.com:19302' },
  { urls: 'stun:stun4.l.google.com:19302' },
];

class WebRTCService {
  private peerConnections: Map<string, RTCPeerConnection> = new Map();

  createPeerConnection(peerId: string, stream: MediaStream): RTCPeerConnection {
    const pc = new RTCPeerConnection({ iceServers: ICE_SERVERS });

    stream.getTracks().forEach((track) => {
      pc.addTrack(track, stream);
    });

    pc.onicecandidate = (event) => {
      if (event.candidate) {
        const socket = getSocket();
        if (socket) {
          socket.emit('ice:candidate', {
            toUserId: peerId,
            candidate: event.candidate.toJSON(),
          });
        }
      }
    };

    pc.ontrack = (event) => {
      const remoteStream = event.streams[0];
      if (remoteStream) {
        const store = (globalThis as any).__webrtcStore;
        if (store) {
          store.getState().addRemoteStream(peerId, remoteStream);
        }
      }
    };

    pc.oniceconnectionstatechange = () => {
      if (
        pc.iceConnectionState === 'disconnected' ||
        pc.iceConnectionState === 'failed'
      ) {
        this.cleanupPeer(peerId);
      }
    };

    this.peerConnections.set(peerId, pc);
    return pc;
  }

  async handleICECandidate(peerId: string, candidate: RTCIceCandidateInit): Promise<void> {
    const pc = this.peerConnections.get(peerId);
    if (pc) {
      try {
        await pc.addIceCandidate(new RTCIceCandidate(candidate));
      } catch (err) {
        console.error('Failed to add ICE candidate:', err);
      }
    }
  }

  async handleSDPOffer(peerId: string, sdp: string): Promise<void> {
    const pc = this.peerConnections.get(peerId);
    if (!pc) return;
    try {
      await pc.setRemoteDescription({ type: 'offer', sdp });
      const answer = await pc.createAnswer();
      await pc.setLocalDescription(answer);
      const socket = getSocket();
      if (socket) {
        socket.emit('sdp:answer', { toUserId: peerId, sdp: answer.sdp });
      }
    } catch (err) {
      console.error('Failed to handle SDP offer:', err);
    }
  }

  async handleSDPAnswer(peerId: string, sdp: string): Promise<void> {
    const pc = this.peerConnections.get(peerId);
    if (pc) {
      try {
        await pc.setRemoteDescription({ type: 'answer', sdp });
      } catch (err) {
        console.error('Failed to handle SDP answer:', err);
      }
    }
  }

  async createAndSendOffer(peerId: string): Promise<void> {
    const pc = this.peerConnections.get(peerId);
    if (!pc) return;
    try {
      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);
      const socket = getSocket();
      if (socket) {
        socket.emit('sdp:offer', { toUserId: peerId, sdp: offer.sdp });
      }
    } catch (err) {
      console.error('Failed to create offer:', err);
    }
  }

  cleanupPeer(peerId: string): void {
    const pc = this.peerConnections.get(peerId);
    if (pc) {
      pc.close();
      this.peerConnections.delete(peerId);
    }
  }

  cleanup(): void {
    this.peerConnections.forEach((pc) => pc.close());
    this.peerConnections.clear();
  }

  getPeerConnection(peerId: string): RTCPeerConnection | undefined {
    return this.peerConnections.get(peerId);
  }
}

export const webrtcService = new WebRTCService();
