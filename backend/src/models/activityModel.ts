import pool from "../config/db";

export interface ListActivitiesFilters {
    from?: string | undefined;
    to?: string | undefined;
    type?: string | undefined;
    page: number;
    limit: number;
}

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

/**
 * Sprint 3 — Activity list with filtering + pagination.
 *
 * Returns `{ activities, total }`. Uses `COUNT(*) OVER()` so we get the total
 * row count in the same round-trip as the page rows — no second query needed.
 */
export const listUserActivities = async (
  userId: string,
  filters: ListActivitiesFilters,
): Promise<{ activities: any[]; total: number }> => {
  const { from, to, type, page, limit } = filters;
  const offset = (page - 1) * limit;

  // Build the WHERE clause + parameter list dynamically so optional filters
  // only become predicates when actually supplied.
  const conditions: string[] = ['user_id = $1'];
  const params: any[] = [userId];

  if (type) {
    params.push(type);
    conditions.push(`type = $${params.length}`);
  }
  if (from) {
    params.push(from);
    conditions.push(`started_at >= $${params.length}`);
  }
  if (to) {
    params.push(to);
    conditions.push(`started_at <= $${params.length}`);
  }

  params.push(limit);
  const limitIdx = params.length;
  params.push(offset);
  const offsetIdx = params.length;

  const query = `
    SELECT *, COUNT(*) OVER() AS _total
    FROM activities
    WHERE ${conditions.join(' AND ')}
    ORDER BY started_at DESC
    LIMIT $${limitIdx} OFFSET $${offsetIdx};
  `;

  const result = await pool.query(query, params);

  const rows = result.rows;
  const total = rows[0]?._total ? Number(rows[0]._total) : 0;
  // Strip the helper column before returning to the controller.
  const activities = rows.map(({ _total, ...rest }) => rest);

  return { activities, total };
};

/**
 * Sprint 3 — Bulk-insert GPS sample batches uploaded mid-recording.
 *
 * Uses an explicit transaction so a partial failure rolls back; uses
 * `unnest(...)` to insert everything in a single query (much faster than
 * looping like `insertActivitySamples` does).
 */
export const bulkInsertActivitySamples = async (
  activityId: string,
  // `| undefined` on each optional is required by `exactOptionalPropertyTypes:
  // true` so the controller can pass Zod's parsed output directly.
  points: Array<{
    ts: string;
    lat: number;
    lng: number;
    elev?: number | undefined;
    speed_mps?: number | undefined;
    hr?: number | undefined;
  }>,
): Promise<number> => {
  if (points.length === 0) return 0;

  const tss: string[] = [];
  const lats: number[] = [];
  const lngs: number[] = [];
  const hrs: number[] = [];
  const altitudes: number[] = [];
  const paces: number[] = [];

  for (const p of points) {
    tss.push(p.ts);
    lats.push(p.lat);
    lngs.push(p.lng);
    hrs.push(p.hr ?? 0);
    altitudes.push(p.elev ?? 0);
    // Convert m/s → s/km (pace) so existing chart code works unchanged.
    paces.push(p.speed_mps && p.speed_mps > 0 ? Math.round(1000 / p.speed_mps) : 0);
  }

  const query = `
    INSERT INTO activity_samples (activity_id, ts, lat, lng, hr, altitude_m, pace_s_per_km)
    SELECT $1, ts, lat, lng, hr, altitude_m, pace_s_per_km
    FROM UNNEST(
      $2::timestamptz[],
      $3::double precision[],
      $4::double precision[],
      $5::integer[],
      $6::double precision[],
      $7::double precision[]
    ) AS t(ts, lat, lng, hr, altitude_m, pace_s_per_km)
    ON CONFLICT (activity_id, ts) DO NOTHING;
  `;

  const result = await pool.query(query, [activityId, tss, lats, lngs, hrs, altitudes, paces]);
  return result.rowCount ?? 0;
};

/**
 * Sprint 3 — Activity detail with route samples + per-activity stats.
 *
 * Wraps the existing `getActivityById` (which already joins samples) and adds
 * an aggregate summary so the frontend can render KPI tiles without a second
 * round-trip.
 */
export const getActivityDetail = async (id: string) => {
  const detail = await getActivityById(id);
  if (!detail) return null;

  const samples = (detail.samples ?? []) as Array<{
    ts: string;
    lat: number;
    lng: number;
    hr: number;
    altitude_m: number;
    pace_s_per_km: number;
  }>;

  const hrSamples = samples.filter((s) => s.hr > 0);
  const avgHrFromSamples = hrSamples.length
    ? Math.round(hrSamples.reduce((sum, s) => sum + s.hr, 0) / hrSamples.length)
    : null;
  const maxHrFromSamples = hrSamples.length
    ? Math.max(...hrSamples.map((s) => s.hr))
    : null;

  return {
    ...detail,
    summary: {
      sample_count: samples.length,
      avg_hr: detail.avg_hr ?? avgHrFromSamples,
      max_hr: detail.max_hr ?? maxHrFromSamples,
      has_route: samples.length > 0,
    },
  };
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