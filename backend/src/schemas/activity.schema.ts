import { z } from 'zod';

/* ============================================================================
 * Activity types — kept in sync with frontend `activity-types.ts`.
 * Static enum because we want simple categorisation, not user-defined types.
 * ========================================================================== */
export const ACTIVITY_TYPES = [
    'RUN',
    'WALK',
    'CYCLE',
    'HIKE',
    'SWIM',
    'STRENGTH',
    'YOGA',
    'HIIT',
    'OTHER',
] as const;

export const activityTypeEnum = z.enum(ACTIVITY_TYPES);

/* ----------------------------------------------------------------------------
 * GET /api/activities — list with filters + pagination
 * -------------------------------------------------------------------------- */
export const listActivitiesQuerySchema = z.object({
    from: z.string().datetime({ message: 'from must be an ISO datetime' }).optional(),
    to: z.string().datetime({ message: 'to must be an ISO datetime' }).optional(),
    type: activityTypeEnum.optional(),
    page: z.coerce.number().int().positive().default(1),
    limit: z.coerce.number().int().positive().max(100).default(20),
});

export type ListActivitiesQuery = z.infer<typeof listActivitiesQuerySchema>;

/* ----------------------------------------------------------------------------
 * POST /api/activities/:id/route — bulk-insert GPS samples while recording
 * -------------------------------------------------------------------------- */
const routePointSchema = z.object({
    ts: z.string().datetime({ message: 'ts must be an ISO datetime' }),
    lat: z.number().min(-90).max(90),
    lng: z.number().min(-180).max(180),
    elev: z.number().optional(),
    speed_mps: z.number().min(0).optional(),
    hr: z.number().int().min(0).max(250).optional(),
});

export const uploadRouteBodySchema = z.object({
    // The frontend recorder POSTs every ~30s, so a batch is normally ~30 points.
    // Cap at 5000 so a single batch comfortably fits the 2 MB JSON limit set
    // in `app.ts` even with all optional fields populated.
    points: z.array(routePointSchema).min(1).max(5000),
});

export type UploadRouteBody = z.infer<typeof uploadRouteBodySchema>;

/* ----------------------------------------------------------------------------
 * Param schemas
 * -------------------------------------------------------------------------- */
export const activityIdParamSchema = z.object({
    id: z.string().uuid({ message: 'Invalid activity id' }),
});
