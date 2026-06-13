import { Router } from 'express';
import { verifyToken } from '../middlewares/authMiddleware';
import { validateParams, validateQuery } from '../middlewares/validateMiddleware';
import {
    listNotificationsQuerySchema,
    notificationIdParamSchema,
} from '../schemas/notification.schema';
import {
    getNotifications,
    getUnreadCountController,
    markAsRead,
    markAllAsRead,
    deleteNotification,
} from '../controllers/notificationController';

const router = Router();
router.use(verifyToken);

router.get('/', validateQuery(listNotificationsQuerySchema), getNotifications);
router.get('/unread-count', getUnreadCountController);
router.patch('/read-all', markAllAsRead);
router.patch('/:id/read', validateParams(notificationIdParamSchema), markAsRead);
router.delete('/:id', validateParams(notificationIdParamSchema), deleteNotification);

export default router;
