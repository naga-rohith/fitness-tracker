import { z } from 'zod';

export const criteriaTypeEnum = z.enum([
    'TOTAL_STEPS',
    'TOTAL_DISTANCE_M',
    'TOTAL_CALORIES',
    'WORKOUT_COUNT',
    'STREAK_DAYS',
    'FRIEND_COUNT',
    'CHALLENGES_JOINED',
    'WATER_DAYS',
]);

export const createBadgeBodySchema = z.object({
    name: z.string().min(1).max(255),
    description: z.string().min(1),
    icon_url: z.string().url().optional().nullable(),
    criteria_type: criteriaTypeEnum,
    criteria_target: z.number().int().positive(),
});
