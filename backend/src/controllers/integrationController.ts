import { Response } from 'express';
import { AuthRequest } from '../middlewares/authMiddleware';
import { successRes, errorRes } from '../utils/response';
import { insertDeviceRecord } from '../models/integrationModel';
import pool from '../config/db';
import { evaluateUserAchievements } from '../services/achievementService';
import { checkGoalProgress } from '../services/goalService';

export const getProviders = async (req: AuthRequest, res: Response): Promise<void> => {
    // This defines the fake wearable integrations your app supports
    const providers = [
        { id: 'mock_apple_watch', type: 'SMARTWATCH', vendor: 'MockApple', name: 'Apple Watch (Simulator)' },
        { id: 'mock_garmin_fenix', type: 'SMARTWATCH', vendor: 'MockGarmin', name: 'Garmin Fenix (Simulator)' },
        { id: 'mock_fitbit', type: 'SMARTWATCH', vendor: 'MockFitbit', name: 'Fitbit Charge (Simulator)' },
        { id: 'mock_smart_scale', type: 'SMART_SCALE', vendor: 'MockWithings', name: 'Withings Scale (Simulator)' }
    ];
    successRes(res, 200, { providers }, 'Available integration providers fetched');
};

export const connectMockDevice = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const { type, vendor, model } = req.body;
        
        if (!type || !vendor) {
            errorRes(res, 400, 'Device type and vendor are required');
            return;
        }

        const device = await insertDeviceRecord(req.user!.id, type, vendor, model || 'Simulator Edition');
        successRes(res, 201, { device }, `Successfully connected ${vendor} mock device`);
    } catch (error) {
        console.error('Device Connection Error:', error);
        errorRes(res, 500, 'Failed to connect mock device');
    }
};

export const forceSimulateHourlyData = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const userId = req.user!.id;

        // 1. Check if the user actually has a connected mock device
        const deviceQuery = `SELECT * FROM devices WHERE user_id = $1 AND is_active = true LIMIT 1;`;
        const deviceRes = await pool.query(deviceQuery, [userId]);

        if (deviceRes.rows.length === 0) {
            errorRes(res, 400, 'No active mock device found. Please connect a device first!');
            return;
        }

        // 2. Fetch the user's latest weight for accurate calorie math (Fallback to 70kg if none)
        const weightQuery = `SELECT weight_kg FROM weight_logs WHERE user_id = $1 ORDER BY ts DESC LIMIT 1;`;
        const weightRes = await pool.query(weightQuery, [userId]);
        const weightKg = weightRes.rows.length > 0 ? parseFloat(weightRes.rows[0].weight_kg) : 70.0;

        // 3. Math Helper to generate random numbers in a range
        const getRandom = (min: number, max: number) => Math.floor(Math.random() * (max - min + 1)) + min;

        // 4. Generate the random, realistic health data
        const hrAvg = getRandom(60, 95); // Resting to light walking Heart Rate
        const spo2Avg = getRandom(96, 100); // Healthy Blood Oxygen
        const stepsInHour = getRandom(50, 1200); // Range of sitting vs walking around

        // 5. Calorie Math: Basal rate (approx 1 cal/kg/hr) + Active burn based on steps and weight ratio
        const restingCalories = weightKg * 1.0;
        const activeCalories = stepsInHour * 0.04 * (weightKg / 70);
        const totalCalories = parseFloat((restingCalories + activeCalories).toFixed(2));

        // 6. Distance & Active Minutes Math
        const distanceMeters = Math.round(stepsInHour * 0.762); // Average human stride is ~0.762m
        const activeMinutes = stepsInHour > 300 ? Math.min(Math.round(stepsInHour / 100), 60) : 0;

        // 7. Insert this generated data into the TimescaleDB telemetry table
        const insertHourlyQuery = `
            INSERT INTO hourly_telemetry (user_id, heart_rate_avg, spo2_avg, steps_in_hour, calories_burned)
            VALUES ($1, $2, $3, $4, $5) RETURNING *;
        `;
        const hourlyResult = await pool.query(insertHourlyQuery, [userId, hrAvg, spo2Avg, stepsInHour, totalCalories]);

        // 8. Upsert into the daily_steps table (Aggregating the day's totals)
        const upsertDailyQuery = `
            INSERT INTO daily_steps (
                user_id, date, steps, distance_m, calories, active_minutes, 
                hours_logged, avg_hr, avg_spo2
            )
            VALUES ($1, CURRENT_DATE, $2, $3, $4, $5, 1, $6, $7)
            ON CONFLICT (user_id, date) 
            DO UPDATE SET 
                steps = daily_steps.steps + EXCLUDED.steps,
                distance_m = daily_steps.distance_m + EXCLUDED.distance_m,
                calories = daily_steps.calories + EXCLUDED.calories,
                active_minutes = daily_steps.active_minutes + EXCLUDED.active_minutes,
                -- Rolling Average Math: ((OldAvg * OldCount) + NewValue) / (OldCount + 1)
                avg_hr = ROUND(((daily_steps.avg_hr * daily_steps.hours_logged) + EXCLUDED.avg_hr) / (daily_steps.hours_logged + 1)),
                avg_spo2 = ((daily_steps.avg_spo2 * daily_steps.hours_logged) + EXCLUDED.avg_spo2) / (daily_steps.hours_logged + 1),
                hours_logged = daily_steps.hours_logged + 1;
        `;
        
        // Pass hrAvg and spo2Avg into the array
        await pool.query(upsertDailyQuery, [
            userId, stepsInHour, distanceMeters, Math.round(totalCalories), activeMinutes, hrAvg, spo2Avg
        ]);

        evaluateUserAchievements(userId).catch((e) =>
            console.error('[simulateHourly] achievement eval failed:', e),
        );
        checkGoalProgress(userId).catch((e) =>
            console.error('[simulateHourly] goal check failed:', e),
        );

        successRes(res, 201, { telemetry: hourlyResult.rows[0] }, 'Successfully generated and aggregated 1 hour of mock data');
    } catch (error) {
        console.error('Simulation Error:', error);
        errorRes(res, 500, 'Failed to generate mock data');
    }
};