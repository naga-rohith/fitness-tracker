import { Response } from "express";
import { AuthRequest } from "../middlewares/authMiddleware";
import {
  insertActivity,
  updateActivityEndTimeAndPolyline,
  getActivityById,
  getActivitiesByUser,
  insertActivitySamples,
  listUserActivities,
  bulkInsertActivitySamples,
  getActivityDetail,
} from "../models/activityModel";
import {
  generatePolyline,
  calculateCaloriesBurned,
  calculateDistance,
} from "../utils/calculations";
import { getUserProfileById } from "../models/userModel";
import { evaluateUserAchievements } from "../services/achievementService";
import { checkGoalProgress } from "../services/goalService";
import { errorRes, successRes } from "../utils/response";
import {
  ACTIVITY_TYPES,
  ListActivitiesQuery,
  UploadRouteBody,
} from "../schemas/activity.schema";

export const startActivity = async (req: AuthRequest, res: Response) => {
  const activityId = await insertActivity(req.user!.id, req.body.type);
  res.status(201).json({ activityId });
};

export const endActivity = async (
  req: AuthRequest,
  res: Response,
): Promise<void> => {
  try {
    const id = req.params.id as string;
    const userId = req.user!.id as string;
    const { duration_s, samples } = req.body;

    const existing = await getActivityById(id);
    if (!existing) {
      errorRes(res, 404, "Activity not found");
      return;
    }
    if (existing.user_id !== userId) {
      errorRes(res, 403, "You do not own this activity");
      return;
    }
    if (existing.ended_at) {
      errorRes(res, 409, "Activity already ended");
      return;
    }

    if (!Array.isArray(samples) || samples.length === 0) {
      errorRes(res, 400, "Valid samples array required");
      return;
    }
    if (typeof duration_s !== "number" || duration_s < 60) {
      errorRes(res, 400, "Activity duration must be at least 60 seconds (1 minute)");
      return;
    }
    if (duration_s > 24 * 60 * 60) {
      errorRes(res, 400, "Activity duration cannot exceed 24 hours");
      return;
    }

    // 2. Formatting: Prepare clean data for DB and Math
    const formattedSamples = samples.map((s: any) => ({
      ts: s.ts || new Date().toISOString(),
      lat: parseFloat(s.lat),
      lng: parseFloat(s.lng),
      hr: parseInt(s.hr) || 0,
      altitude_m: parseFloat(s.altitude_m) || 0,
      pace_s_per_km: parseFloat(s.pace_s_per_km) || 0,
    }));

    // 3. Orchestration: Save samples
    await insertActivitySamples(id, formattedSamples);

    // 4. Calculate Metrics using the formatted samples
    let totalDistanceKm = 0;
    let totalHr = 0;
    let maxHr = 0;

    for (let i = 0; i < formattedSamples.length - 1; i++) {
      const current = formattedSamples[i]!;
      const next = formattedSamples[i + 1]!;

      totalDistanceKm += calculateDistance(
        current.lat,
        current.lng,
        next.lat,
        next.lng,
      );
      totalHr += current.hr || 0;
      maxHr = Math.max(maxHr, current.hr || 0);
    }

    const avgHr = Math.round(totalHr / formattedSamples.length);
    const distanceM = Math.round(totalDistanceKm * 1000);

    // Use formattedSamples for polyline generation
    const polylineStr = generatePolyline(formattedSamples);

    const profile = await getUserProfileById(userId);
    if (!profile) {
      errorRes(res, 404, "User profile not found");
      return;
    }

    const calories = calculateCaloriesBurned(
      avgHr || 120,
      parseFloat(profile.weight_kg as string),
      25,
      duration_s / 60,
    );

    const activity = await updateActivityEndTimeAndPolyline(
      id,
      duration_s,
      polylineStr,
      calories,
      distanceM,
      avgHr,
      maxHr,
    );

    evaluateUserAchievements(userId).catch((e) =>
      console.error("[endActivity] achievement eval failed:", e),
    );
    checkGoalProgress(userId).catch((e) =>
      console.error("[endActivity] goal check failed:", e),
    );

    successRes(res, 200, { activity }, "Activity finalized");
  } catch (error) {
    console.error("End Activity Error:", error);
    errorRes(res, 500, "Failed to finalize activity");
  }
};

export const getRouteData = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const id = req.params.id as string;
    const userId = req.user!.id as string;
    const activity = await getActivityById(id);

    if (!activity) {
      errorRes(res, 404, "Activity not found");
      return;
    }
    if (activity.user_id !== userId) {
      errorRes(res, 403, "You do not own this activity");
      return;
    }

    res.status(200).json({
      type: "Feature",
      properties: {
        activity_id: activity.id,
        type: activity.type,
        distance_m: activity.distance_m,
        duration_s: activity.duration_s,
        calories: activity.calories,
      },
      geometry: {
        type: "LineString",
        coordinates: (activity.samples ?? []).map((s: any) => [s.lng, s.lat]),
      },
    });
  } catch (error) {
    console.error("Get Route Error:", error);
    errorRes(res, 500, "Failed to fetch route");
  }
};

/**
 * Sprint 3 — GET /api/activities
 *
 * Query is validated upstream by `validateQuery(listActivitiesQuerySchema)`,
 * so we trust `req.query` here. Returns a paged list along with `total` so
 * the frontend can render pagination without a second request.
 */
export const getActivityHistory = async (
  req: AuthRequest,
  res: Response,
): Promise<void> => {
  try {
    const userId = req.user!.id;
    const { from, to, type, page, limit } =
      req.query as unknown as ListActivitiesQuery;

    const { activities, total } = await listUserActivities(userId, {
      from,
      to,
      type,
      page,
      limit,
    });

    successRes(
      res,
      200,
      {
        activities,
        pagination: {
          page,
          limit,
          total,
          total_pages: Math.max(1, Math.ceil(total / limit)),
        },
      },
      "Activities fetched",
    );
  } catch (error) {
    console.error("Fetch Activities Error:", error);
    errorRes(res, 500, "Failed to fetch history");
  }
};

/**
 * Sprint 3 — GET /api/activities/types
 *
 * Static enum exposed as an API so the frontend can build its dropdowns from
 * the source-of-truth list. Cached aggressively (24h) because it never changes
 * within a deploy.
 */
export const getActivityTypes = async (
  _req: AuthRequest,
  res: Response,
): Promise<void> => {
  res.setHeader("Cache-Control", "public, max-age=86400");
  successRes(res, 200, { types: ACTIVITY_TYPES }, "Activity types");
};

/**
 * Sprint 3 — GET /api/activities/:id
 *
 * Returns the activity row with its samples + an aggregate summary block.
 * Owner check is enforced: returns 403 if you didn't record this activity.
 */
export const getActivityDetailHandler = async (
  req: AuthRequest,
  res: Response,
): Promise<void> => {
  try {
    const id = req.params.id as string;
    const userId = req.user!.id as string;

    const activity = await getActivityDetail(id);
    if (!activity) {
      errorRes(res, 404, "Activity not found");
      return;
    }
    if (activity.user_id !== userId) {
      errorRes(res, 403, "You do not own this activity");
      return;
    }

    successRes(res, 200, { activity }, "Activity detail fetched");
  } catch (error) {
    console.error("Activity Detail Error:", error);
    errorRes(res, 500, "Failed to fetch activity");
  }
};

/**
 * Sprint 3 — POST /api/activities/:id/route
 *
 * Streaming GPS uploader used by the in-progress recorder. The client buffers
 * points client-side and POSTs them in batches every ~30s so a dropped
 * connection only loses the latest batch, not the whole session.
 *
 * Body is validated by `uploadRouteBodySchema`.
 */
export const uploadActivityRoute = async (
  req: AuthRequest,
  res: Response,
): Promise<void> => {
  try {
    const id = req.params.id as string;
    const userId = req.user!.id as string;
    const { points } = req.body as UploadRouteBody;

    const existing = await getActivityById(id);
    if (!existing) {
      errorRes(res, 404, "Activity not found");
      return;
    }
    if (existing.user_id !== userId) {
      errorRes(res, 403, "You do not own this activity");
      return;
    }
    if (existing.ended_at) {
      errorRes(res, 409, "Cannot upload route to a completed activity");
      return;
    }

    const inserted = await bulkInsertActivitySamples(id, points);

    successRes(
      res,
      200,
      { activity_id: id, received: points.length, inserted },
      "Route batch ingested",
    );
  } catch (error) {
    console.error("Upload Route Error:", error);
    errorRes(res, 500, "Failed to ingest route batch");
  }
};

export const simulateMockActivity = async (
  req: AuthRequest,
  res: Response,
): Promise<void> => {
  try {
    const userId = req.user!.id as string;
    const activityType: string = req.body.type || "RUN";
    const sampleCount: number = Math.min(Math.max(req.body.sample_count || 60, 5), 600);
    const startLat: number = parseFloat(req.body.start_lat) || 12.9716;
    const startLng: number = parseFloat(req.body.start_lng) || 77.5946;

    const id = await insertActivity(userId, activityType);

    const samples: Array<{
      ts: string;
      lat: number;
      lng: number;
      hr: number;
      altitude_m: number;
      pace_s_per_km: number;
    }> = [];
    const now = Date.now();
    for (let i = 0; i < sampleCount; i++) {
      samples.push({
        ts: new Date(now + i * 1000).toISOString(),
        lat: startLat + i * 0.00005 + (Math.random() - 0.5) * 0.00001,
        lng: startLng + i * 0.00005 + (Math.random() - 0.5) * 0.00001,
        hr: 110 + Math.round(Math.random() * 40),
        altitude_m: 900 + Math.round(Math.random() * 5),
        pace_s_per_km: 300 + Math.round(Math.random() * 60),
      });
    }
    await insertActivitySamples(id, samples);

    successRes(
      res,
      201,
      { activity_id: id, sample_count: samples.length },
      "Mock activity created with GPS samples",
    );
  } catch (error) {
    console.error("Simulate Mock Activity Error:", error);
    errorRes(res, 500, "Simulation failed");
  }
};
