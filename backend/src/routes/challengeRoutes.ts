import { Router } from 'express';
import { verifyToken } from '../middlewares/authMiddleware';
import { createChallenge, joinChallenge, getLeaderboard } from '../controllers/challengeController';

const router = Router();

router.use(verifyToken); // Require login for all challenge endpoints

router.post('/', createChallenge);
router.post('/:id/join', joinChallenge);
router.get('/:id/leaderboard', getLeaderboard);

export default router;