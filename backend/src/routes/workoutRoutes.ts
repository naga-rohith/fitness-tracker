import { Router } from 'express';
import { assignPlan, completeSet, createPlan, getExercises } from '../controllers/workoutController';
import { verifyToken } from '../middlewares/authMiddleware';
import { requireRole } from '../middlewares/rbacMiddleware';

const router = Router();

router.get('/library', verifyToken, requireRole(['USER', 'TRAINER', 'ADMIN']), getExercises);
router.post('/plans', verifyToken, requireRole(['TRAINER', 'ADMIN']), createPlan);
router.post('/assign', verifyToken, requireRole(['TRAINER', 'ADMIN']), assignPlan);
router.post('/sets/complete', verifyToken, requireRole(['USER', 'TRAINER', 'ADMIN']), completeSet);

export default router;