import { Router } from 'express';
import { verifyToken } from '../middlewares/authMiddleware';
import { startActivity, endActivity, getActivityHistory, getRouteData, simulateMockActivity } from '../controllers/activityController';

const router = Router();
router.use(verifyToken);

router.post('/start', startActivity);
router.post('/:id/end', endActivity);
router.get('/', getActivityHistory);
router.get('/:id/route', getRouteData);
router.post('/mock-simulate', simulateMockActivity); // For testing GPS arrays

export default router;