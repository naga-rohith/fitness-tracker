import { Router } from 'express';
import { getExercises } from '../controllers/workoutController';

const router = Router();

router.get('/library', getExercises);

export default router;