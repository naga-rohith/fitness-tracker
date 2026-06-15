import { z } from 'zod';

/* ============================================================================
 * Helpers — `YYYY-MM-DD` date strings are how we exchange days with the
 * frontend (matches the DATE parser override in `config/db.ts` that returns
 * raw strings instead of JS Date objects).
 * ========================================================================== */
const dateString = z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be YYYY-MM-DD');

const rangeQueryBase = z
    .object({
        from: dateString.optional(),
        to: dateString.optional(),
    })
    .refine(
        (q) => !q.from || !q.to || q.from <= q.to,
        { message: '`from` must be on or before `to`' },
    );

/* ----------------------------------------------------------------------------
 * GET /api/health/weight?from=YYYY-MM-DD&to=YYYY-MM-DD
 * -------------------------------------------------------------------------- */
export const weightRangeQuerySchema = rangeQueryBase;
export type WeightRangeQuery = z.infer<typeof weightRangeQuerySchema>;

/* ----------------------------------------------------------------------------
 * GET /api/health/water?date=YYYY-MM-DD
 * -------------------------------------------------------------------------- */
export const waterDayQuerySchema = z.object({
    date: dateString.optional(),
});
export type WaterDayQuery = z.infer<typeof waterDayQuerySchema>;

/* ----------------------------------------------------------------------------
 * GET /api/health/water/history?from=YYYY-MM-DD&to=YYYY-MM-DD
 *
 * Returns one row per day in the requested range (defaults to last 30 days).
 * Hard-capped at 400 days so a 1-year heatmap fits comfortably but a runaway
 * query can't take down the server.
 * -------------------------------------------------------------------------- */
export const waterHistoryQuerySchema = rangeQueryBase.refine(
    (q) => {
        if (!q.from || !q.to) return true;
        const days = (Date.parse(q.to) - Date.parse(q.from)) / 86_400_000;
        return days <= 400;
    },
    { message: 'Water history range cannot exceed 400 days' },
);
export type WaterHistoryQuery = z.infer<typeof waterHistoryQuerySchema>;

/* ----------------------------------------------------------------------------
 * GET /api/health/sleep?from=YYYY-MM-DD&to=YYYY-MM-DD
 * -------------------------------------------------------------------------- */
export const sleepRangeQuerySchema = rangeQueryBase;
export type SleepRangeQuery = z.infer<typeof sleepRangeQuerySchema>;

/* ----------------------------------------------------------------------------
 * GET /api/health/heart-rate?from=YYYY-MM-DD&to=YYYY-MM-DD&granularity=hour
 *
 * Range is hard-capped at 31 days because the response could otherwise grow
 * unbounded (a year of `raw` data could be hundreds of thousands of rows).
 * -------------------------------------------------------------------------- */
export const hrGranularityEnum = z.enum(['raw', 'hour', 'day']);

export const heartRateRangeQuerySchema = rangeQueryBase
    .extend({
        granularity: hrGranularityEnum.default('hour'),
    })
    .refine(
        (q) => {
            if (!q.from || !q.to) return true;
            const fromMs = Date.parse(q.from);
            const toMs = Date.parse(q.to);
            const days = (toMs - fromMs) / (1000 * 60 * 60 * 24);
            return days <= 31;
        },
        { message: 'Heart rate range cannot exceed 31 days' },
    );

export type HeartRateRangeQuery = z.infer<typeof heartRateRangeQuerySchema>;
