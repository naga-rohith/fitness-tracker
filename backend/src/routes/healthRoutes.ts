import { Router } from 'express';
import { logWeight, logWater, logSleep, getDashboardMetrics, getHealthTrends } from '../controllers/healthController';
import { verifyToken } from '../middlewares/authMiddleware';

const router = Router();

// All health endpoints require the user to be logged in
router.use(verifyToken);

router.get('/dashboard', getDashboardMetrics);
router.post('/weight', logWeight);
router.post('/water', logWater);
router.post('/sleep', logSleep);
router.get('/trends', getHealthTrends);

export default router;