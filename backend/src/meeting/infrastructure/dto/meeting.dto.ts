import { z } from 'zod';

export const createMeetingSchema = z.object({
  title: z
    .string()
    .min(1, 'Title is required')
    .max(200, 'Title must be at most 200 characters'),
  description: z.string().max(1000).optional(),
});

export const joinMeetingSchema = z.object({
  speakLanguage: z.string().length(2, 'Language code must be 2 characters').optional().default('en'),
  hearLanguage: z.string().length(2, 'Language code must be 2 characters').optional().default('en'),
});

export const updateMeetingSchema = z.object({
  title: z.string().min(1).max(200).optional(),
  description: z.string().max(1000).optional(),
});

export type CreateMeetingInput = z.infer<typeof createMeetingSchema>;
export type JoinMeetingInput = z.infer<typeof joinMeetingSchema>;
export type UpdateMeetingInput = z.infer<typeof updateMeetingSchema>;
