import pool from '../config/db';

export const insertWeightLog = async (userId: string, weightKg: number, bodyFatPct?: number, source: string = 'MANUAL') => {
    // Upsert logic: If they log weight twice in one day, it updates the existing record
    const query = `
        INSERT INTO weight_logs (user_id, ts, weight_kg, body_fat_pct, source)
        VALUES ($1, NOW(), $2, $3, $4)
        ON CONFLICT (user_id, ((ts AT TIME ZONE 'UTC')::DATE)) 
        DO UPDATE SET weight_kg = EXCLUDED.weight_kg, body_fat_pct = EXCLUDED.body_fat_pct
        RETURNING *;
    `;
    const result = await pool.query(query, [userId, weightKg, bodyFatPct, source]);
    return result.rows[0];
};

export const insertWaterLog = async (userId: string, date: string, ml: number) => {
    // Upsert logic: Adds the new water amount to the existing daily total
    const query = `
        INSERT INTO water_logs (user_id, date, ml)
        VALUES ($1, $2, $3)
        ON CONFLICT (user_id, date) 
        DO UPDATE SET ml = water_logs.ml + EXCLUDED.ml
        RETURNING *;
    `;
    const result = await pool.query(query, [userId, date, ml]);
    return result.rows[0];
};

export const insertSleepSession = async (userId: string, startAt: string, endAt: string, durationMin: number, score: number) => {
    const query = `
        INSERT INTO sleep_sessions (user_id, start_at, end_at, duration_min, score)
        VALUES ($1, $2, $3, $4, $5) RETURNING *;
    `;
    const result = await pool.query(query, [userId, startAt, endAt, durationMin, score]);
    return result.rows[0];
};

export const getDailyAggregates = async (userId: string, targetDate: string) => {
    // This query pulls from 3 different tables to build a unified dashboard view
    const query = `
        SELECT 
            (SELECT ml FROM water_logs WHERE user_id = $1 AND date = $2) as water_ml,
            (SELECT weight_kg FROM weight_logs WHERE user_id = $1 ORDER BY ts DESC LIMIT 1) as current_weight,
            (
                SELECT json_build_object('steps', SUM(steps_in_hour), 'calories', SUM(calories_burned))
                FROM hourly_telemetry 
                WHERE user_id = $1 AND ts::date = $2
            ) as telemetry,
            (
                SELECT json_build_object('duration_min', duration_min, 'score', score)
                FROM sleep_sessions 
                WHERE user_id = $1 AND start_at::date = $2 
                ORDER BY start_at DESC LIMIT 1
            ) as sleep
    `;
    const result = await pool.query(query, [userId, targetDate]);
    return result.rows[0];
};

/* ============================================================================
 * Sprint 3 — Range readers
 *
 * Each function below backs one of the new `GET /api/health/*` endpoints
 * added in Sprint 3. They share a few conventions:
 *
 *   - All date inputs are `YYYY-MM-DD` strings (the `pg` DATE parser is
 *     overridden in `config/db.ts` to keep them as strings end-to-end, so
 *     no timezone drift can sneak in).
 *   - Default range is the last 30 days when `from`/`to` are omitted.
 *   - Results are returned in chronological order, ready to graph.
 * ========================================================================== */

const DEFAULT_RANGE_DAYS = 30;

const resolveRange = (
    from: string | undefined,
    to: string | undefined,
): { from: string; to: string } => {
    const today = new Date().toISOString().split('T')[0]!;
    const resolvedTo = to ?? today;
    if (from) return { from, to: resolvedTo };

    const start = new Date(resolvedTo);
    start.setUTCDate(start.getUTCDate() - (DEFAULT_RANGE_DAYS - 1));
    return { from: start.toISOString().split('T')[0]!, to: resolvedTo };
};

/**
 * GET /api/health/weight — daily weight history with optional body fat %.
 *
 * `weight_logs` upserts by (user_id, date) so there's at most one row per
 * day already; we just slice by the requested range.
 */
export const getWeightHistory = async (
    userId: string,
    from: string | undefined,
    to: string | undefined,
) => {
    const range = resolveRange(from, to);
    const query = `
        SELECT
            (ts AT TIME ZONE 'UTC')::date AS date,
            weight_kg,
            body_fat_pct,
            source,
            ts
        FROM weight_logs
        WHERE user_id = $1
          AND (ts AT TIME ZONE 'UTC')::date BETWEEN $2 AND $3
        ORDER BY ts ASC;
    `;
    const result = await pool.query(query, [userId, range.from, range.to]);
    return { range, entries: result.rows };
};

/**
 * GET /api/health/water — total ml for a given date with the user's goal.
 *
 * The frontend renders the glass animation by dividing `total_ml / glass_ml`.
 * `glass_ml` is fixed at 250 here to match the standard 250ml glass on the
 * UI side; everything else (totals, goal) is data-driven.
 */
export const getWaterForDate = async (
    userId: string,
    date: string,
) => {
    const query = `
        SELECT COALESCE(ml, 0) AS total_ml
        FROM water_logs
        WHERE user_id = $1 AND date = $2;
    `;
    const result = await pool.query(query, [userId, date]);

    // Goal lives in the user's preferences blob; default 2L if unset.
    const goalQuery = `
        SELECT COALESCE(
            (notification_prefs ->> 'water_goal_ml')::int,
            2000
        ) AS goal_ml
        FROM user_preferences
        WHERE user_id = $1;
    `;
    const goalResult = await pool.query(goalQuery, [userId]);

    const totalMl: number = Number(result.rows[0]?.total_ml ?? 0);
    const goalMl: number = Number(goalResult.rows[0]?.goal_ml ?? 2000);
    const glassMl = 250;

    return {
        date,
        total_ml: totalMl,
        goal_ml: goalMl,
        glass_ml: glassMl,
        glasses_consumed: Math.floor(totalMl / glassMl),
        goal_glasses: Math.ceil(goalMl / glassMl),
        percent_complete: goalMl > 0 ? Math.min(100, Math.round((totalMl / goalMl) * 100)) : 0,
    };
};

/**
 * GET /api/health/water/history — daily water totals over a date range.
 *
 * Returns the user's `total_ml` per day with the calculated `glasses` count
 * and a `percent` against the user's saved goal. Days with no logs are
 * omitted (the frontend fills gaps client-side for the heatmap so cells line
 * up perfectly with the calendar grid).
 */
export const getWaterHistory = async (
    userId: string,
    from: string | undefined,
    to: string | undefined,
) => {
    const range = resolveRange(from, to);

    // Resolve the goal once so every day can be measured against it
    const goalResult = await pool.query(
        `
        SELECT COALESCE(
            (notification_prefs ->> 'water_goal_ml')::int,
            2000
        ) AS goal_ml
        FROM user_preferences
        WHERE user_id = $1;
        `,
        [userId],
    );
    const goalMl: number = Number(goalResult.rows[0]?.goal_ml ?? 2000);
    const glassMl = 250;

    const result = await pool.query(
        `
        SELECT
            date,
            ml AS total_ml
        FROM water_logs
        WHERE user_id = $1
          AND date BETWEEN $2 AND $3
        ORDER BY date ASC;
        `,
        [userId, range.from, range.to],
    );

    const entries = result.rows.map((row) => {
        const totalMl = Number(row.total_ml ?? 0);
        return {
            date: row.date as string,
            total_ml: totalMl,
            glasses: Math.floor(totalMl / glassMl),
            percent: goalMl > 0
                ? Math.min(100, Math.round((totalMl / goalMl) * 100))
                : 0,
        };
    });

    return {
        range,
        goal_ml: goalMl,
        glass_ml: glassMl,
        goal_glasses: Math.ceil(goalMl / glassMl),
        entries,
    };
};

/**
 * GET /api/health/sleep — sleep sessions over a date range.
 *
 * We group sessions by the calendar date of `start_at` so the frontend can
 * trivially plot one row per night.
 */
export const getSleepHistory = async (
    userId: string,
    from: string | undefined,
    to: string | undefined,
) => {
    const range = resolveRange(from, to);
    const query = `
        SELECT
            (start_at AT TIME ZONE 'UTC')::date AS date,
            start_at,
            end_at,
            duration_min,
            score
        FROM sleep_sessions
        WHERE user_id = $1
          AND (start_at AT TIME ZONE 'UTC')::date BETWEEN $2 AND $3
        ORDER BY start_at ASC;
    `;
    const result = await pool.query(query, [userId, range.from, range.to]);
    return { range, sessions: result.rows };
};

/**
 * GET /api/health/heart-rate — HR series at the requested granularity.
 *
 * We don't have a dedicated `heart_rate_samples` table; HR is captured in
 * two places:
 *   - `hourly_telemetry.heart_rate_avg` for passive device data
 *   - `activity_samples.hr` for per-second data inside workouts
 *
 * For `day` granularity we average the hourly telemetry. For `hour` we
 * return it as-is. For `raw` we pull from activity_samples (these are the
 * only sub-hour points we actually have).
 */
export const getHeartRateHistory = async (
    userId: string,
    from: string | undefined,
    to: string | undefined,
    granularity: 'raw' | 'hour' | 'day',
) => {
    const range = resolveRange(from, to);

    let query: string;
    const params = [userId, range.from, range.to];

    if (granularity === 'day') {
        query = `
            SELECT
                ts::date AS bucket,
                ROUND(AVG(heart_rate_avg))::int AS hr_avg,
                MAX(heart_rate_avg)::int AS hr_max,
                MIN(heart_rate_avg)::int AS hr_min,
                COUNT(*)::int AS sample_count
            FROM hourly_telemetry
            WHERE user_id = $1
              AND ts::date BETWEEN $2 AND $3
              AND heart_rate_avg IS NOT NULL
            GROUP BY ts::date
            ORDER BY ts::date ASC;
        `;
    } else if (granularity === 'hour') {
        query = `
            SELECT
                ts AS bucket,
                heart_rate_avg AS hr_avg,
                heart_rate_avg AS hr_max,
                heart_rate_avg AS hr_min,
                1 AS sample_count
            FROM hourly_telemetry
            WHERE user_id = $1
              AND ts::date BETWEEN $2 AND $3
              AND heart_rate_avg IS NOT NULL
            ORDER BY ts ASC;
        `;
    } else {
        // raw — second-resolution data from activities only
        query = `
            SELECT
                s.ts AS bucket,
                s.hr AS hr_avg,
                s.hr AS hr_max,
                s.hr AS hr_min,
                1 AS sample_count
            FROM activity_samples s
            JOIN activities a ON a.id = s.activity_id
            WHERE a.user_id = $1
              AND s.ts::date BETWEEN $2 AND $3
              AND s.hr > 0
            ORDER BY s.ts ASC
            LIMIT 10000;
        `;
    }

    const result = await pool.query(query, params);
    return { range, granularity, points: result.rows };
};

// Add this to the bottom of src/models/health.model.ts

export const getTrendsData = async (userId: string, period: string, targetDate: string) => {
    let query = '';
    let queryParams: any[] = [userId];

    switch (period) {
        case 'today':
        case 'selected_day':
            query = `
                SELECT 
                    ts as time_label, 
                    heart_rate_avg, spo2_avg, steps_in_hour, calories_burned
                FROM hourly_telemetry 
                WHERE user_id = $1 AND ts::date = $2::date
                ORDER BY ts ASC;
            `;
            queryParams.push(targetDate);
            break;

        case 'week':
            query = `
                SELECT 
                    ds.date as time_label, 
                    ds.steps, ds.distance_m, ds.calories, ds.active_minutes,
                    ds.avg_hr, ds.avg_spo2,
                    COALESCE(ss.total_sleep_min, 0) as sleep_duration,
                    COALESCE(ss.avg_score, 0) as sleep_score
                FROM daily_steps ds
                -- Join the sleep table to get daily sleep totals
                LEFT JOIN (
                    SELECT start_at::date as sleep_date, SUM(duration_min) as total_sleep_min, ROUND(AVG(score)) as avg_score
                    FROM sleep_sessions WHERE user_id = $1 GROUP BY start_at::date
                ) ss ON ds.date = ss.sleep_date
                WHERE ds.user_id = $1 AND ds.date >= CURRENT_DATE - INTERVAL '7 days'
                ORDER BY ds.date ASC;
            `;
            break;

        case 'month':
            query = `
                SELECT 
                    ds.date as time_label, 
                    ds.steps, ds.distance_m, ds.calories, ds.active_minutes,
                    ds.avg_hr, ds.avg_spo2,
                    COALESCE(ss.total_sleep_min, 0) as sleep_duration,
                    COALESCE(ss.avg_score, 0) as sleep_score
                FROM daily_steps ds
                LEFT JOIN (
                    SELECT start_at::date as sleep_date, SUM(duration_min) as total_sleep_min, ROUND(AVG(score)) as avg_score
                    FROM sleep_sessions WHERE user_id = $1 GROUP BY start_at::date
                ) ss ON ds.date = ss.sleep_date
                WHERE ds.user_id = $1 AND ds.date >= CURRENT_DATE - INTERVAL '30 days'
                ORDER BY ds.date ASC;
            `;
            break;

        case 'year':
            query = `
                SELECT 
                    DATE_TRUNC('month', date) as time_label, 
                    SUM(steps) as steps, 
                    SUM(distance_m) as distance_m, 
                    SUM(calories) as calories, 
                    SUM(active_minutes) as active_minutes
                FROM daily_steps 
                WHERE user_id = $1 AND date >= CURRENT_DATE - INTERVAL '1 year'
                GROUP BY DATE_TRUNC('month', date)
                ORDER BY time_label ASC;
            `;
            break;
            
        default:
            throw new Error('Invalid period'); // Failsafe for the backend
    }

    const result = await pool.query(query, queryParams);
    return result.rows;
};