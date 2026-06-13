import { Router } from 'express';
import { getProviders, connectMockDevice, forceSimulateHourlyData } from '../controllers/integrationController';
import { verifyToken } from '../middlewares/authMiddleware';

const router = Router();

router.use(verifyToken);

router.get('/providers', getProviders);
router.post('/mock-connect', connectMockDevice);

router.post('/simulate-hour', forceSimulateHourlyData);

export default router;