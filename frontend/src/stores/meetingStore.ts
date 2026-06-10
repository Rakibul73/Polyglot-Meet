import { create } from 'zustand';
import type { Meeting, Participant } from '@/types';

interface MeetingState {
  currentMeeting: Meeting | null;
  participants: Participant[];
  isInMeeting: boolean;
  isAudioMuted: boolean;
  setMeeting: (meeting: Meeting) => void;
  addParticipant: (participant: Participant) => void;
  removeParticipant: (userId: string) => void;
  updateAudio: (userId: string, isAudioOn: boolean) => void;
  clearMeeting: () => void;
  setAudioMuted: (muted: boolean) => void;
}

export const useMeetingStore = create<MeetingState>((set) => ({
  currentMeeting: null,
  participants: [],
  isInMeeting: false,
  isAudioMuted: false,

  setMeeting: (meeting) =>
    set({
      currentMeeting: meeting,
      participants: meeting.participants || [],
      isInMeeting: meeting.status === 'active',
    }),

  addParticipant: (participant) =>
    set((state) => ({
      participants: state.participants.some((p) => p.userId === participant.userId)
        ? state.participants
        : [...state.participants, participant],
    })),

  removeParticipant: (userId) =>
    set((state) => ({
      participants: state.participants.filter((p) => p.userId !== userId),
    })),

  updateAudio: (userId, isAudioOn) =>
    set((state) => ({
      participants: state.participants.map((p) =>
        p.userId === userId ? { ...p, isAudioOn } : p,
      ),
    })),

  clearMeeting: () =>
    set({
      currentMeeting: null,
      participants: [],
      isInMeeting: false,
    }),

  setAudioMuted: (muted) => set({ isAudioMuted: muted }),
}));
