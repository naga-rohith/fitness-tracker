import { Response } from 'express';
import { AuthRequest } from '../middlewares/authMiddleware';
import { successRes, errorRes } from '../utils/response';
import {
    getNotificationsByUser,
    getUnreadCount,
    markNotificationAsRead,
    markAllNotificationsAsRead,
    deleteNotificationById,
} from '../models/notificationModel';

export const getNotifications = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const userId = req.user!.id as string;
        const page = Number((req.query as any).page) || 1;
        const limit = Math.min(Number((req.query as any).limit) || 20, 100);
        const unreadOnly = (req.query as any).unread === 'true';
        const offset = (page - 1) * limit;

        const [notifications, unreadCount] = await Promise.all([
            getNotificationsByUser(userId, limit, offset, unreadOnly),
            getUnreadCount(userId),
        ]);

        successRes(
            res,
            200,
            { page, limit, unread_count: unreadCount, notifications },
            'Notifications fetched successfully',
        );
    } catch (error) {
        console.error('Get Notifications Error:', error);
        errorRes(res, 500, 'Failed to fetch notifications');
    }
};

export const getUnreadCountController = async (
    req: AuthRequest,
    res: Response,
): Promise<void> => {
    try {
        const count = await getUnreadCount(req.user!.id as string);
        successRes(res, 200, { unread_count: count }, 'Unread count fetched');
    } catch (error) {
        console.error('Unread Count Error:', error);
        errorRes(res, 500, 'Failed to fetch unread count');
    }
};

export const markAsRead = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const userId = req.user!.id as string;
        const notificationId = req.params.id as string;

        const updated = await markNotificationAsRead(notificationId, userId);
        if (!updated) {
            errorRes(res, 404, 'Notification not found or already read');
            return;
        }
        successRes(res, 200, { notification: updated }, 'Notification marked as read');
    } catch (error) {
        console.error('Mark As Read Error:', error);
        errorRes(res, 500, 'Failed to update notification');
    }
};

export const markAllAsRead = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const updatedCount = await markAllNotificationsAsRead(req.user!.id as string);
        successRes(res, 200, { updated_count: updatedCount }, 'All notifications marked as read');
    } catch (error) {
        console.error('Mark All Read Error:', error);
        errorRes(res, 500, 'Failed to update notifications');
    }
};

export const deleteNotification = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const userId = req.user!.id as string;
        const notificationId = req.params.id as string;
        const ok = await deleteNotificationById(notificationId, userId);
        if (!ok) {
            errorRes(res, 404, 'Notification not found');
            return;
        }
        successRes(res, 200, null, 'Notification deleted');
    } catch (error) {
        console.error('Delete Notification Error:', error);
        errorRes(res, 500, 'Failed to delete notification');
    }
};
