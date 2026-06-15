import { Router } from 'express';
import {
    logWeight,
    logWater,
    logSleep,
    getDashboardMetrics,
    getHealthTrends,
    getHrZones,
    getWeightRange,
    getWaterDay,
    getWaterRange,
    getSleepRange,
    getHeartRateRange,
} from '../controllers/healthController';
import { verifyToken } from '../middlewares/authMiddleware';
import { validateQuery } from '../middlewares/validateMiddleware';
import {
    weightRangeQuerySchema,
    waterDayQuerySchema,
    waterHistoryQuerySchema,
    sleepRangeQuerySchema,
    heartRateRangeQuerySchema,
} from '../schemas/health.schema';

const router = Router();

router.use(verifyToken);

// Existing endpoints (Sprint 2)
router.get('/dashboard', getDashboardMetrics);
router.post('/weight', logWeight);
router.post('/water', logWater);
router.post('/sleep', logSleep);
router.get('/trends', getHealthTrends);
router.get('/hr-zones', getHrZones);

// Sprint 3 — range readers for the Health tabs
router.get('/weight', validateQuery(weightRangeQuerySchema), getWeightRange);
// `/water/history` must come BEFORE `/water` even though Express matches by
// exact string, it makes the route-order convention explicit for future edits.
router.get(
    '/water/history',
    validateQuery(waterHistoryQuerySchema),
    getWaterRange,
);
router.get('/water', validateQuery(waterDayQuerySchema), getWaterDay);
router.get('/sleep', validateQuery(sleepRangeQuerySchema), getSleepRange);
router.get(
    '/heart-rate',
    validateQuery(heartRateRangeQuerySchema),
    getHeartRateRange,
);

export default router;
