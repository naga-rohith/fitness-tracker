import { z } from 'zod';

export const listNotificationsQuerySchema = z.object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
    unread: z.union([z.literal('true'), z.literal('false')]).optional(),
});

export const notificationIdParamSchema = z.object({
    id: z.string().uuid('Invalid notification id'),
});
