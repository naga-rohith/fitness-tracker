import { Router } from 'express';
import { completeOnboarding, createTrainer, getProfile, updateProfile, uploadProfileImage } from '../controllers/userController';
import { getMyPreferences, updateMyPreferences } from '../controllers/preferenceController';
import { verifyToken } from '../middlewares/authMiddleware';
import { requireRole } from '../middlewares/rbacMiddleware';
import { validateBody } from '../middlewares/validateMiddleware';
import { updatePreferencesSchema } from '../schemas/preference.schema';

const router = Router();

router.post('/trainers', verifyToken, requireRole(['ADMIN']), createTrainer);

router.post('/onboarding', verifyToken, completeOnboarding);
router.get('/me', verifyToken, getProfile);
router.patch('/me', verifyToken, updateProfile);
router.post('/me/image', verifyToken, uploadProfileImage);

// Sprint 2 — user preferences (theme / palette / units / notification toggles)
router.get('/me/preferences', verifyToken, getMyPreferences);
router.patch(
    '/me/preferences',
    verifyToken,
    validateBody(updatePreferencesSchema),
    updateMyPreferences,
);

export default router;