import { Router } from 'express';
import { verifyToken } from '../middlewares/authMiddleware';
import {
    startActivity,
    endActivity,
    getActivityHistory,
    getRouteData,
    simulateMockActivity,
    getActivityTypes,
    getActivityDetailHandler,
    uploadActivityRoute,
} from '../controllers/activityController';
import {
    validateQuery,
    validateBody,
    validateParams,
} from '../middlewares/validateMiddleware';
import {
    listActivitiesQuerySchema,
    uploadRouteBodySchema,
    activityIdParamSchema,
} from '../schemas/activity.schema';

const router = Router();
router.use(verifyToken);

// Static / collection routes must come BEFORE `/:id` routes so Express
// doesn't capture literal strings ("types", "mock-simulate") as ids.
router.get('/types', getActivityTypes);
router.get('/', validateQuery(listActivitiesQuerySchema), getActivityHistory);
router.post('/start', startActivity);
router.post('/mock-simulate', simulateMockActivity);

// Per-activity routes.
router.get(
    '/:id',
    validateParams(activityIdParamSchema),
    getActivityDetailHandler,
);
router.get(
    '/:id/route',
    validateParams(activityIdParamSchema),
    getRouteData,
);
router.post(
    '/:id/route',
    validateParams(activityIdParamSchema),
    validateBody(uploadRouteBodySchema),
    uploadActivityRoute,
);
router.post(
    '/:id/end',
    validateParams(activityIdParamSchema),
    endActivity,
);

export default router;
