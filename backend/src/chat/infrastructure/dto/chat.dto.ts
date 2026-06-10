import { z } from 'zod';

export const sendMessageSchema = z.object({
  content: z
    .string()
    .min(1, 'Message content is required')
    .max(5000, 'Message must be at most 5000 characters'),
});

export type SendMessageInput = z.infer<typeof sendMessageSchema>;
