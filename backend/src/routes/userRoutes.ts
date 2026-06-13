import { Router } from 'express';
import { completeOnboarding, createTrainer, getProfile, updateProfile, uploadProfileImage } from '../controllers/userController';
import { verifyToken } from '../middlewares/authMiddleware';
import { requireRole } from '../middlewares/rbacMiddleware';

const router = Router();

router.post('/trainers', verifyToken, requireRole(['ADMIN']), createTrainer);

router.post('/onboarding', verifyToken, completeOnboarding);
router.get('/me', verifyToken, getProfile);
router.patch('/me', verifyToken, updateProfile);
router.post('/me/image', verifyToken, uploadProfileImage);

export default router;