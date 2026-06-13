import { z } from 'zod';

export const goalTypeEnum = z.enum(['STEPS', 'DISTANCE', 'CALORIES', 'ACTIVE_MIN', 'WORKOUTS']);
export const goalPeriodEnum = z.enum(['DAILY', 'WEEKLY', 'MONTHLY']);

export const createGoalBodySchema = z.object({
    type: goalTypeEnum,
    target: z.number().int().positive('Target must be a positive integer'),
    period: goalPeriodEnum,
});

export const updateGoalBodySchema = z.object({
    target: z.number().int().positive().optional(),
    active: z.boolean().optional(),
}).refine((d) => d.target !== undefined || d.active !== undefined, {
    message: 'Provide at least one field (target or active) to update',
});

export const goalIdParamSchema = z.object({
    id: z.string().uuid('Invalid goal id'),
});
