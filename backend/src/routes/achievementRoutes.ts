import { Router } from 'express';
import { verifyToken } from '../middlewares/authMiddleware';
import { requireRole } from '../middlewares/rbacMiddleware';
import { validateBody } from '../middlewares/validateMiddleware';
import { createBadgeBodySchema } from '../schemas/achievement.schema';
import {
    listBadges,
    getMyAchievements,
    evaluateAchievements,
    createBadge,
} from '../controllers/achievementController';

const router = Router();
router.use(verifyToken);

router.get('/badges', listBadges);
router.get('/me', getMyAchievements);
router.post('/evaluate', evaluateAchievements);
router.post(
    '/admin/badges',
    requireRole(['ADMIN']),
    validateBody(createBadgeBodySchema),
    createBadge,
);

export default router;
