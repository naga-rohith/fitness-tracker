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
  GpsSample,
  calculateDistance,
} from "../utils/calculations";
import { getUserProfileById } from "../models/userModel";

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
    const { duration_s, samples } = req.body;

    // 1. Validation
    if (!Array.isArray(samples) || samples.length === 0) {
      res
        .status(400)
        .json({ status: "error", message: "Valid samples array required" });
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

    // 5. Finalize with Profile Data
    const profile = await getUserProfileById(req.user!.id);
    if (!profile) {
      res
        .status(404)
        .json({ status: "error", message: "User profile not found" });
      return;
    }

    const calories = calculateCaloriesBurned(
      avgHr || 120,
      parseFloat(profile.weight_kg as string),
      25,
      duration_s / 60,
    );

    // 6. Update Activity Summary in DB
    const activity = await updateActivityEndTimeAndPolyline(
      id,
      duration_s,
      polylineStr,
      calories,
      distanceM,
      avgHr,
      maxHr,
    );

    res.status(200).json({ status: "success", data: { activity } });
  } catch (error) {
    console.error("End Activity Error:", error);
    res
      .status(500)
      .json({ status: "error", message: "Failed to finalize activity" });
  }
};

export const getRouteData = async (req: AuthRequest, res: Response) => {
  const activity = await getActivityById(req.params.id as string);
  // Returns GeoJSON-friendly format for Mapbox
  res.status(200).json({
    type: "Feature",
    geometry: {
      type: "LineString",
      coordinates: activity.samples.map((s: any) => [s.lng, s.lat]),
    },
  });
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

// 2. Add this for the mock simulation
export const simulateMockActivity = async (
  req: AuthRequest,
  res: Response,
): Promise<void> => {
  try {
    // This is a test endpoint to verify GPS array saving
    const { activity_id, samples } = req.body;
    // Here you would insert samples into activity_samples table
    res.status(200).json({ status: "success", message: "Mock data received" });
  } catch (error) {
    res.status(500).json({ status: "error", message: "Simulation failed" });
  }
};
