import { z } from 'zod';

export const joinRoomSchema = z.object({
  meetingId: z.string().uuid('Invalid meeting ID'),
  userId: z.string().uuid('Invalid user ID'),
});

export const leaveRoomSchema = z.object({
  meetingId: z.string().uuid('Invalid meeting ID'),
});

export const signalSchema = z.object({
  to: z.string().min(1, 'Target socket ID is required'),
  signal: z.unknown(),
});

export const sdpSchema = z.object({
  to: z.string().min(1, 'Target socket ID is required'),
  sdp: z.string().min(1, 'SDP is required'),
});

export const iceCandidateSchema = z.object({
  to: z.string().min(1, 'Target socket ID is required'),
  candidate: z.string().min(1, 'ICE candidate is required'),
});

export const muteToggleSchema = z.object({
  meetingId: z.string().uuid('Invalid meeting ID'),
  isMuted: z.boolean(),
});

export type JoinRoomInput = z.infer<typeof joinRoomSchema>;
export type LeaveRoomInput = z.infer<typeof leaveRoomSchema>;
export type SignalInput = z.infer<typeof signalSchema>;
export type SdpInput = z.infer<typeof sdpSchema>;
export type IceCandidateInput = z.infer<typeof iceCandidateSchema>;
export type MuteToggleInput = z.infer<typeof muteToggleSchema>;
