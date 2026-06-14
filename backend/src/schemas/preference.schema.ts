import { z } from 'zod';

const themeEnum = z.enum(['light', 'dark', 'system']);
const paletteEnum = z.enum(['default', 'forest', 'ocean', 'sunset']);
const unitsEnum = z.enum(['METRIC', 'IMPERIAL']);

/**
 * PATCH body — every field is optional so the client can update one thing
 * at a time (e.g. just `theme`). Empty body is rejected by .refine() below
 * to avoid silent no-op writes.
 */
export const updatePreferencesSchema = z
    .object({
        theme: themeEnum.optional(),
        palette: paletteEnum.optional(),
        units: unitsEnum.optional(),
        notification_prefs: z.record(z.string(), z.unknown()).optional(),
    })
    .refine((data) => Object.keys(data).length > 0, {
        message:
            'At least one preference field is required (theme, palette, units, or notification_prefs).',
    });

export type UpdatePreferencesInput = z.infer<typeof updatePreferencesSchema>;
