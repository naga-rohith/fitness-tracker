import { Response } from "express";
import { AuthRequest } from "../middlewares/authMiddleware";
import {
  insertActivity,
  updateActivityEndTimeAndPolyline,
  getActivityById,
  getActivitiesByUser,
  insertActivitySamples,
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

// 1. Add this function to handle history
export const getActivityHistory = async (
  req: AuthRequest,
  res: Response,
): Promise<void> => {
  try {
    const userId = req.user!.id;
    // Assuming page/limit from query params
    const page = parseInt(req.query.page as string) || 1;
    const limit = 10;
    const offset = (page - 1) * limit;

    const activities = await getActivitiesByUser(userId, limit, offset);
    res.status(200).json({ status: "success", data: { activities } });
  } catch (error) {
    console.error("Fetch Activities Error:", error);
    res
      .status(500)
      .json({ status: "error", message: "Failed to fetch history" });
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
