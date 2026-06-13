import { Response } from 'express';
import { AuthRequest } from '../middlewares/authMiddleware';
import { successRes, errorRes } from '../utils/response';
import {
    searchFoods,
    insertFood,
    insertNutritionLog,
    getLogsByDate,
    getDailySummary,
    deleteNutritionLog,
    MealType,
} from '../models/nutritionModel';

const today = (): string => new Date().toISOString().slice(0, 10);

export const searchFoodsController = async (
    req: AuthRequest,
    res: Response,
): Promise<void> => {
    try {
        const q = (req.query as any).q as string;
        const limit = Number((req.query as any).limit) || 20;
        const foods = await searchFoods(q, limit);
        successRes(res, 200, { foods, count: foods.length }, 'Foods fetched');
    } catch (error) {
        console.error('Search Foods Error:', error);
        errorRes(res, 500, 'Failed to search foods');
    }
};

export const createFood = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const { name, brand, serving_g, calories, protein_g, carbs_g, fat_g } = req.body as {
            name: string;
            brand?: string | null;
            serving_g: number;
            calories: number;
            protein_g?: number | null;
            carbs_g?: number | null;
            fat_g?: number | null;
        };
        const isAdmin = req.user!.role === 'ADMIN';
        const food = await insertFood(
            name,
            brand ?? null,
            serving_g,
            calories,
            protein_g ?? null,
            carbs_g ?? null,
            fat_g ?? null,
            isAdmin ? 'SYSTEM' : 'USER',
        );
        successRes(res, 201, { food }, 'Food added to library');
    } catch (error) {
        console.error('Create Food Error:', error);
        errorRes(res, 500, 'Failed to create food');
    }
};

export const logMeal = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const userId = req.user!.id as string;
        const {
            ts,
            meal,
            food_id,
            name,
            calories,
            protein_g,
            carbs_g,
            fat_g,
        } = req.body as {
            ts?: string;
            meal: MealType;
            food_id?: string | null;
            name?: string | null;
            calories: number;
            protein_g?: number | null;
            carbs_g?: number | null;
            fat_g?: number | null;
        };

        const tsValue = ts ?? new Date().toISOString();
        const log = await insertNutritionLog(
            userId,
            tsValue,
            meal,
            food_id ?? null,
            name ?? null,
            calories,
            protein_g ?? null,
            carbs_g ?? null,
            fat_g ?? null,
        );

        successRes(res, 201, { log }, 'Meal logged successfully');
    } catch (error) {
        console.error('Log Meal Error:', error);
        errorRes(res, 500, 'Failed to log meal');
    }
};

export const getDailyLogs = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const userId = req.user!.id as string;
        const date = ((req.query as any).date as string) || today();
        const logs = await getLogsByDate(userId, date);
        successRes(res, 200, { date, logs, count: logs.length }, 'Logs fetched');
    } catch (error) {
        console.error('Get Daily Logs Error:', error);
        errorRes(res, 500, 'Failed to fetch logs');
    }
};

export const getDailySummaryController = async (
    req: AuthRequest,
    res: Response,
): Promise<void> => {
    try {
        const userId = req.user!.id as string;
        const date = ((req.query as any).date as string) || today();
        const summary = await getDailySummary(userId, date);
        successRes(res, 200, { summary }, 'Daily summary fetched');
    } catch (error) {
        console.error('Daily Summary Error:', error);
        errorRes(res, 500, 'Failed to fetch summary');
    }
};

export const deleteLog = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const userId = req.user!.id as string;
        const logId = req.params.id as string;
        const ok = await deleteNutritionLog(logId, userId);
        if (!ok) {
            errorRes(res, 404, 'Nutrition log not found');
            return;
        }
        successRes(res, 200, null, 'Nutrition log deleted');
    } catch (error) {
        console.error('Delete Log Error:', error);
        errorRes(res, 500, 'Failed to delete log');
    }
};
