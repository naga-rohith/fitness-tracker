import { Response } from 'express';
import { AuthRequest } from '../middlewares/authMiddleware';
import { successRes, errorRes } from '../utils/response';
import {
    getAllBadges,
    getUserAchievements,
    insertBadge,
    getUserStats,
    CriteriaType,
} from '../models/achievementModel';
import { evaluateUserAchievements } from '../services/achievementService';

export const listBadges = async (_req: AuthRequest, res: Response): Promise<void> => {
    try {
        const badges = await getAllBadges();
        successRes(res, 200, { badges }, 'Badges fetched');
    } catch (error) {
        console.error('List Badges Error:', error);
        errorRes(res, 500, 'Failed to fetch badges');
    }
};

export const getMyAchievements = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const userId = req.user!.id as string;
        const [achievements, stats] = await Promise.all([
            getUserAchievements(userId),
            getUserStats(userId),
        ]);
        successRes(
            res,
            200,
            { achievements, count: achievements.length, stats },
            'Your achievements fetched',
        );
    } catch (error) {
        console.error('My Achievements Error:', error);
        errorRes(res, 500, 'Failed to fetch achievements');
    }
};

export const evaluateAchievements = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const userId = req.user!.id as string;
        const newlyEarned = await evaluateUserAchievements(userId);
        successRes(
            res,
            200,
            { newly_earned: newlyEarned, count: newlyEarned.length },
            newlyEarned.length > 0
                ? `Congrats! You earned ${newlyEarned.length} new badge(s)`
                : 'No new badges yet — keep going!',
        );
    } catch (error) {
        console.error('Evaluate Achievements Error:', error);
        errorRes(res, 500, 'Failed to evaluate achievements');
    }
};

export const createBadge = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const { name, description, icon_url, criteria_type, criteria_target } = req.body as {
            name: string;
            description: string;
            icon_url?: string | null;
            criteria_type: CriteriaType;
            criteria_target: number;
        };
        const badge = await insertBadge(
            name,
            description,
            icon_url ?? null,
            criteria_type,
            criteria_target,
        );
        successRes(res, 201, { badge }, 'Badge created successfully');
    } catch (error: any) {
        if (error.code === '23505') {
            errorRes(res, 409, 'A badge with this name already exists');
            return;
        }
        console.error('Create Badge Error:', error);
        errorRes(res, 500, 'Failed to create badge');
    }
};
