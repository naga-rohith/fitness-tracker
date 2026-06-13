import { z } from 'zod';

export const mealTypeEnum = z.enum(['BREAKFAST', 'LUNCH', 'DINNER', 'SNACK']);

export const searchFoodsQuerySchema = z.object({
    q: z.string().min(1, 'Search query is required'),
    limit: z.coerce.number().int().min(1).max(100).default(20),
});

export const createFoodBodySchema = z.object({
    name: z.string().min(1).max(255),
    brand: z.string().max(255).optional().nullable(),
    serving_g: z.number().int().positive(),
    calories: z.number().int().nonnegative(),
    protein_g: z.number().nonnegative().optional().nullable(),
    carbs_g: z.number().nonnegative().optional().nullable(),
    fat_g: z.number().nonnegative().optional().nullable(),
});

export const logMealBodySchema = z.object({
    ts: z.string().datetime({ offset: true }).optional(),
    meal: mealTypeEnum,
    food_id: z.string().uuid().optional().nullable(),
    name: z.string().max(255).optional().nullable(),
    calories: z.number().int().nonnegative(),
    protein_g: z.number().nonnegative().optional().nullable(),
    carbs_g: z.number().nonnegative().optional().nullable(),
    fat_g: z.number().nonnegative().optional().nullable(),
});

export const dateQuerySchema = z.object({
    date: z
        .string()
        .regex(/^\d{4}-\d{2}-\d{2}$/, 'date must be YYYY-MM-DD')
        .optional(),
});

export const logIdParamSchema = z.object({
    id: z.string().uuid(),
});
