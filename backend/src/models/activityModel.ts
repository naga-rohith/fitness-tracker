import pool from "../config/db";

export const insertActivity = async (userId: string, type: string) => {
    const query = `INSERT INTO activities (user_id, type, source, started_at) VALUES ($1, $2, 'MANUAL', NOW()) RETURNING id;`;
    const res = await pool.query(query, [userId, type]);
    return res.rows[0].id;
};

export const insertActivitySamples = async (activityId: string, samples: any[]) => {
    const client = await pool.connect();
    try {
        const query = `
            INSERT INTO activity_samples (activity_id, ts, lat, lng, hr, altitude_m, pace_s_per_km)
            VALUES ($1, $2, $3, $4, $5, $6, $7)
            ON CONFLICT (activity_id, ts) DO NOTHING; 
        `;
        for (const s of samples) {
            await client.query(query, [
                activityId, 
                s.ts, 
                s.lat, 
                s.lng, 
                s.hr || 0, 
                s.altitude_m || 0, 
                s.pace_s_per_km || 0
            ]);
        }
    } finally {
        client.release();
    }
};

export const updateActivityEndTimeAndPolyline = async (id: string, duration_s: number, polyline: string, calories: number, distance_m: number, avg_hr: number, max_hr: number) => {
    const query = `UPDATE activities SET ended_at = NOW(), duration_s = $1, route_polyline = $2, calories = $3, distance_m = $4, avg_hr = $5, max_hr = $6 WHERE id = $7 RETURNING *;`;
    const res = await pool.query(query, [duration_s, polyline, calories, distance_m, avg_hr, max_hr, id]);
    return res.rows[0];
};

export const getActivitiesByUser = async (
  userId: string,
  limit: number,
  offset: number,
) => {
  const res = await pool.query(
    `SELECT * FROM activities WHERE user_id = $1 ORDER BY started_at DESC LIMIT $2 OFFSET $3`,
    [userId, limit, offset],
  );
  return res.rows;
};

export const updateActivityMetrics = async (
  id: string,
  duration_s: number,
  polyline: string,
  calories: number,
  distance_m: number,
  avg_hr: number,
  max_hr: number,
) => {
  const query = `
        UPDATE activities 
        SET ended_at = NOW(), duration_s = $1, route_polyline = $2, calories = $3, 
            distance_m = $4, avg_hr = $5, max_hr = $6
        WHERE id = $7 RETURNING *;
    `;
  const res = await pool.query(query, [
    duration_s,
    polyline,
    calories,
    distance_m,
    avg_hr,
    max_hr,
    id,
  ]);
  return res.rows[0];
};

export const getActivityById = async (id: string) => {
    const query = `
        SELECT a.*, COALESCE(json_agg(s.* ORDER BY s.ts ASC) FILTER (WHERE s.activity_id IS NOT NULL), '[]') as samples 
        FROM activities a 
        LEFT JOIN activity_samples s ON a.id = s.activity_id 
        WHERE a.id = $1 GROUP BY a.id;
    `;
    const res = await pool.query(query, [id]);
    return res.rows[0];
};