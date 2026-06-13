import { Router } from 'express';
import { verifyToken } from '../middlewares/authMiddleware';
import { sendFriendRequest, updateFriendStatus, getMyFriends, getFeed, addReaction, addComment , createPost} from '../controllers/socialController';

const router = Router();

router.use(verifyToken);

router.post('/friends/request', sendFriendRequest);
router.patch('/friends/:id/status', updateFriendStatus); // Matches your Pastebin exactly!
router.get('/friends', getMyFriends);

router.post('/feed', createPost);
router.get('/feed', getFeed);
router.post('/feed/:id/react', addReaction);
router.post('/feed/:id/comment', addComment);

export default router;