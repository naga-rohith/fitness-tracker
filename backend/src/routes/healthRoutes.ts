import { Router } from 'express';
import { logWeight, logWater, logSleep, getDashboardMetrics, getHealthTrends, getHrZones } from '../controllers/healthController';
import { verifyToken } from '../middlewares/authMiddleware';

const router = Router();

router.use(verifyToken);

router.get('/dashboard', getDashboardMetrics);
router.post('/weight', logWeight);
router.post('/water', logWater);
router.post('/sleep', logSleep);
router.get('/trends', getHealthTrends);
router.get('/hr-zones', getHrZones);

export default router;