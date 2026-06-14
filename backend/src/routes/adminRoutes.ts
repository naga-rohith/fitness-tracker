import { Router } from 'express';
import { verifyToken } from '../middlewares/authMiddleware';
import { requireRole } from '../middlewares/rbacMiddleware';
import { dashboardSummary } from '../controllers/adminController';

const router = Router();

// Every route in this file is ADMIN-only.
router.use(verifyToken);
router.use(requireRole(['ADMIN']));

router.get('/dashboard-summary', dashboardSummary);

export default router;
