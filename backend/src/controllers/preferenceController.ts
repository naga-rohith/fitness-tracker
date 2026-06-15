import { Response } from 'express';
import { AuthRequest } from '../middlewares/authMiddleware';
import { successRes, errorRes } from '../utils/response';
import {
    getOrCreatePreferences,
    upsertPreferences,
} from '../models/preferenceModel';
import type { UpdatePreferencesInput } from '../schemas/preference.schema';

/**
 * GET /api/users/me/preferences
 * Returns the caller's preferences. Auto-creates a default row on first hit.
 */
export const getMyPreferences = async (
    req: AuthRequest,
    res: Response,
): Promise<void> => {
    try {
        const userId = req.user!.id;
        const preferences = await getOrCreatePreferences(userId);
        successRes(res, 200, { preferences }, 'Preferences fetched successfully');
    } catch (error) {
        console.error('Get Preferences Error:', error);
        errorRes(res, 500, 'Failed to fetch preferences');
    }
};

/**
 * PATCH /api/users/me/preferences
 * Partial update. Validation happens in the Zod middleware, so any field
 * that reaches us here is type-safe and within the CHECK constraints.
 */
export const updateMyPreferences = async (
    req: AuthRequest,
    res: Response,
): Promise<void> => {
    try {
        const userId = req.user!.id;
        const updates = req.body as UpdatePreferencesInput;

        const preferences = await upsertPreferences(userId, updates);
        successRes(res, 200, { preferences }, 'Preferences updated successfully');
    } catch (error) {
        console.error('Update Preferences Error:', error);
        errorRes(res, 500, 'Failed to update preferences');
    }
};
