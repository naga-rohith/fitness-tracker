import { Router } from 'express';
import { createTrainer } from '../controllers/userController';
import { verifyToken } from '../middlewares/authMiddleware';
import { requireRole } from '../middlewares/rbacMiddleware';

const router = Router();

router.post('/trainers', verifyToken, requireRole(['ADMIN']), createTrainer);

export default router;