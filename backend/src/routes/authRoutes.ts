import { Router } from 'express';
import { registerUser, loginUser, refreshToken, logoutUser  } from '../controllers/authController';
import { verifyToken } from '../middlewares/authMiddleware';

const router = Router();

router.post('/register', registerUser);
router.post('/login', loginUser);
router.post('/refresh', refreshToken);
router.post('/logout', verifyToken, logoutUser);

export default router;