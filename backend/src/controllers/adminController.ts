import { Response } from 'express';
import { AuthRequest } from '../middlewares/authMiddleware';
import { successRes, errorRes } from '../utils/response';
import { getAdminDashboardSummary } from '../models/adminModel';

/**
 * GET /api/admin/dashboard-summary
 * Platform-wide health metrics for the ADMIN-only dashboard widget.
 */
export const dashboardSummary = async (
    _req: AuthRequest,
    res: Response,
): Promise<void> => {
    try {
        const summary = await getAdminDashboardSummary();
        successRes(res, 200, summary, 'Admin dashboard summary fetched');
    } catch (error) {
        console.error('Admin Dashboard Summary Error:', error);
        errorRes(res, 500, 'Failed to fetch admin dashboard summary');
    }
};
