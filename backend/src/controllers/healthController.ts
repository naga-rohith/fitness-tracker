import { Response } from 'express';
import { AuthRequest } from '../middlewares/authMiddleware';
import { successRes, errorRes } from '../utils/response';
import {
    insertWeightLog,
    insertWaterLog,
    insertSleepSession,
    getDailyAggregates,
    getTrendsData,
    getWeightHistory,
    getWaterForDate,
    getWaterHistory,
    getSleepHistory,
    getHeartRateHistory,
} from '../models/healthModel';
import { getUserProfileById } from '../models/userModel';
import { calculateHeartRateZones } from '../utils/calculations';
import {
    WeightRangeQuery,
    WaterDayQuery,
    WaterHistoryQuery,
    SleepRangeQuery,
    HeartRateRangeQuery,
} from '../schemas/health.schema';

export const logWeight = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const { weight_kg, body_fat_pct, source } = req.body;
        
        // Fix: Call errorRes, then return void
        if (!weight_kg) {
            errorRes(res, 400, 'Weight (kg) is required');
            return;
        }

        const log = await insertWeightLog(req.user!.id, weight_kg, body_fat_pct, source);
        successRes(res, 201, { log }, 'Weight logged successfully');
    } catch (error) {
        console.error('Weight Log Error:', error);
        errorRes(res, 500, 'Failed to log weight');
    }
};

export const logWater = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const { date, ml } = req.body; 
        
        // Fix: Call errorRes, then return void
        if (!date || !ml) {
            errorRes(res, 400, 'Date and ML amount are required');
            return;
        }

        const log = await insertWaterLog(req.user!.id, date, ml);
        successRes(res, 201, { log }, 'Water intake updated');
    } catch (error) {
        console.error('Water Log Error:', error);
        errorRes(res, 500, 'Failed to log water');
    }
};

export const logSleep = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const { start_at, end_at, score } = req.body;
        
        // Fix: Call errorRes, then return void
        if (!start_at || !end_at) {
            errorRes(res, 400, 'Start and End times are required');
            return;
        }

        const startTime = new Date(start_at).getTime();
        const endTime = new Date(end_at).getTime();
        const durationMin = Math.round((endTime - startTime) / 60000);

        const log = await insertSleepSession(req.user!.id, start_at, end_at, durationMin, score);
        successRes(res, 201, { log }, 'Sleep session logged');
    } catch (error) {
        console.error('Sleep Log Error:', error);
        errorRes(res, 500, 'Failed to log sleep');
    }
};

export const getDashboardMetrics = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        // 1. Set the default date first (Guaranteed to be a string)
        let targetDate = new Date().toISOString().split('T')[0];
        
        // 2. Safely override it if the query parameter exists and is a string
        if (req.query.date && typeof req.query.date === 'string') {
            targetDate = req.query.date;
        }
        
        const metrics = await getDailyAggregates(req.user!.id, targetDate as string);
        
        const dashboard = {
            date: targetDate,
            water_ml: metrics?.water_ml || 0,
            current_weight: metrics?.current_weight || null,
            steps: metrics?.telemetry?.steps || 0,
            calories_burned: metrics?.telemetry?.calories || 0,
            sleep: metrics?.sleep || null
        };

        successRes(res, 200, { dashboard }, 'Dashboard metrics fetched');
    } catch (error) {
        console.error('Dashboard Fetch Error:', error);
        errorRes(res, 500, 'Failed to fetch dashboard data');
    }
};

export const getHrZones = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const userId = req.user!.id as string;
        const profile = await getUserProfileById(userId);
        if (!profile) {
            errorRes(res, 404, 'Profile not found. Complete onboarding first.');
            return;
        }

        let maxHr = profile.max_hr;
        if (!maxHr) {
            if (!profile.dob) {
                errorRes(res, 400, 'Provide max_hr in your profile or set DOB to estimate it.');
                return;
            }
            const ageYears = Math.floor(
                (Date.now() - new Date(profile.dob).getTime()) / (1000 * 60 * 60 * 24 * 365.25),
            );
            maxHr = 220 - ageYears;
        }

        const zones = calculateHeartRateZones(maxHr);
        successRes(
            res,
            200,
            { max_hr: maxHr, resting_hr: profile.resting_hr ?? null, zones },
            'Heart rate zones computed',
        );
    } catch (error) {
        console.error('HR Zones Error:', error);
        errorRes(res, 500, 'Failed to compute HR zones');
    }
};

/* ============================================================================
 * Sprint 3 — Range readers used by the new Health page tabs.
 *
 * Queries are validated upstream by `validateQuery(...)` middleware, so we
 * trust `req.query` here.
 * ========================================================================== */

export const getWeightRange = async (
    req: AuthRequest,
    res: Response,
): Promise<void> => {
    try {
        const { from, to } = req.query as unknown as WeightRangeQuery;
        const data = await getWeightHistory(req.user!.id, from, to);
        successRes(res, 200, data, 'Weight history fetched');
    } catch (error) {
        console.error('Weight Range Error:', error);
        errorRes(res, 500, 'Failed to fetch weight history');
    }
};

export const getWaterDay = async (
    req: AuthRequest,
    res: Response,
): Promise<void> => {
    try {
        const { date } = req.query as unknown as WaterDayQuery;
        const target = date ?? new Date().toISOString().split('T')[0]!;
        const data = await getWaterForDate(req.user!.id, target);
        successRes(res, 200, data, 'Water intake fetched');
    } catch (error) {
        console.error('Water Day Error:', error);
        errorRes(res, 500, 'Failed to fetch water intake');
    }
};

export const getWaterRange = async (
    req: AuthRequest,
    res: Response,
): Promise<void> => {
    try {
        const { from, to } = req.query as unknown as WaterHistoryQuery;
        const data = await getWaterHistory(req.user!.id, from, to);
        successRes(res, 200, data, 'Water history fetched');
    } catch (error) {
        console.error('Water History Error:', error);
        errorRes(res, 500, 'Failed to fetch water history');
    }
};

export const getSleepRange = async (
    req: AuthRequest,
    res: Response,
): Promise<void> => {
    try {
        const { from, to } = req.query as unknown as SleepRangeQuery;
        const data = await getSleepHistory(req.user!.id, from, to);
        successRes(res, 200, data, 'Sleep history fetched');
    } catch (error) {
        console.error('Sleep Range Error:', error);
        errorRes(res, 500, 'Failed to fetch sleep history');
    }
};

export const getHeartRateRange = async (
    req: AuthRequest,
    res: Response,
): Promise<void> => {
    try {
        const { from, to, granularity } =
            req.query as unknown as HeartRateRangeQuery;
        const data = await getHeartRateHistory(
            req.user!.id,
            from,
            to,
            granularity,
        );
        successRes(res, 200, data, 'Heart rate history fetched');
    } catch (error) {
        console.error('Heart Rate Range Error:', error);
        errorRes(res, 500, 'Failed to fetch heart rate history');
    }
};

export const getHealthTrends = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const userId = req.user!.id;
        const period = (req.query.period as string) || 'week';
        
        // Grab the date if provided, otherwise default to today
        const targetDate = (req.query.date as string) || new Date().toISOString().split('T')[0];

        // 1. Controller validates the input
        const validPeriods = ['today', 'selected_day', 'week', 'month', 'year'];
        if (!validPeriods.includes(period)) {
            errorRes(res, 400, 'Invalid period. Use today, selected_day, week, month, or year.');
            return;
        }

        // 2. Controller asks the Model for data
        const dataPoints = await getTrendsData(userId, period, targetDate as string);
        
        // 3. Controller sends the response
        successRes(res, 200, { 
            period,
            dataPoints 
        }, 'Health trends fetched successfully');

    } catch (error) {
        console.error('Trends Fetch Error:', error);
        errorRes(res, 500, 'Failed to fetch trend data');
    }
};