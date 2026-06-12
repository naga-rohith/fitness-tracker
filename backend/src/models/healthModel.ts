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