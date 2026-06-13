import { z } from 'zod';

export const connectionTypeEnum = z.enum(['TRAINER', 'PROVIDER']);
export const connectionStatusEnum = z.enum(['PENDING', 'ACTIVE', 'REVOKED']);

export const requestConnectionBodySchema = z.object({
    professional_id: z.string().uuid(),
    type: connectionTypeEnum,
});

export const updateConnectionStatusBodySchema = z.object({
    status: z.enum(['ACTIVE', 'REVOKED']),
});

export const connectionIdParamSchema = z.object({
    id: z.string().uuid(),
});

export const feedbackBodySchema = z.object({
    user_id: z.string().uuid(),
    reference_type: z.string().max(50).optional().nullable(),
    reference_id: z.string().uuid().optional().nullable(),
    note: z.string().min(1),
});

export const feedbackQuerySchema = z.object({
    user_id: z.string().uuid().optional(),
    reference_id: z.string().uuid().optional(),
});
