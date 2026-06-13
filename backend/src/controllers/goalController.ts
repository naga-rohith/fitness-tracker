import { Response } from 'express';
import { AuthRequest } from '../middlewares/authMiddleware';
import { successRes, errorRes } from '../utils/response';
import {
    insertGoal,
    getActiveGoals,
    getGoalById,
    updateGoal,
    deactivateGoal,
    computeProgress,
    GoalType,
    GoalPeriod,
} from '../models/goalModel';
import { checkGoalProgress } from '../services/goalService';

export const createGoal = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const userId = req.user!.id as string;
        const { type, target, period } = req.body as {
            type: GoalType;
            target: number;
            period: GoalPeriod;
        };

        const goal = await insertGoal(userId, null, type, target, period);
        successRes(res, 201, { goal }, 'Goal created successfully');
    } catch (error) {
        console.error('Create Goal Error:', error);
        errorRes(res, 500, 'Failed to create goal');
    }
};

export const listGoals = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const userId = req.user!.id as string;
        const goals = await getActiveGoals(userId);

        const withProgress = await Promise.all(goals.map((g) => computeProgress(g)));

        successRes(res, 200, { goals: withProgress }, 'Goals fetched');
    } catch (error) {
        console.error('List Goals Error:', error);
        errorRes(res, 500, 'Failed to fetch goals');
    }
};

export const getGoalProgressController = async (
    req: AuthRequest,
    res: Response,
): Promise<void> => {
    try {
        const userId = req.user!.id as string;
        const goalId = req.params.id as string;

        const goal = await getGoalById(goalId, userId);
        if (!goal) {
            errorRes(res, 404, 'Goal not found');
            return;
        }

        const progress = await computeProgress(goal);
        successRes(res, 200, { progress }, 'Goal progress fetched');
    } catch (error) {
        console.error('Goal Progress Error:', error);
        errorRes(res, 500, 'Failed to fetch goal progress');
    }
};

export const updateGoalController = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const userId = req.user!.id as string;
        const goalId = req.params.id as string;
        const updates = req.body as { target?: number; active?: boolean };

        const updated = await updateGoal(goalId, userId, updates);
        if (!updated) {
            errorRes(res, 404, 'Goal not found');
            return;
        }
        successRes(res, 200, { goal: updated }, 'Goal updated');
    } catch (error) {
        console.error('Update Goal Error:', error);
        errorRes(res, 500, 'Failed to update goal');
    }
};

export const deleteGoalController = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const userId = req.user!.id as string;
        const goalId = req.params.id as string;

        const ok = await deactivateGoal(goalId, userId);
        if (!ok) {
            errorRes(res, 404, 'Goal not found');
            return;
        }
        successRes(res, 200, null, 'Goal deactivated');
    } catch (error) {
        console.error('Delete Goal Error:', error);
        errorRes(res, 500, 'Failed to delete goal');
    }
};

export const checkProgressController = async (
    req: AuthRequest,
    res: Response,
): Promise<void> => {
    try {
        const userId = req.user!.id as string;
        const results = await checkGoalProgress(userId);
        successRes(res, 200, { progress: results }, 'Goal progress evaluated');
    } catch (error) {
        console.error('Check Progress Error:', error);
        errorRes(res, 500, 'Failed to check progress');
    }
};
