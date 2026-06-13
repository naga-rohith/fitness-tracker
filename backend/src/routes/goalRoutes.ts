import { Router } from 'express';
import { verifyToken } from '../middlewares/authMiddleware';
import { validateBody, validateParams } from '../middlewares/validateMiddleware';
import {
    createGoalBodySchema,
    updateGoalBodySchema,
    goalIdParamSchema,
} from '../schemas/goal.schema';
import {
    createGoal,
    listGoals,
    getGoalProgressController,
    updateGoalController,
    deleteGoalController,
    checkProgressController,
} from '../controllers/goalController';

const router = Router();
router.use(verifyToken);

router.post('/', validateBody(createGoalBodySchema), createGoal);
router.get('/', listGoals);
router.post('/check-progress', checkProgressController);
router.get('/:id/progress', validateParams(goalIdParamSchema), getGoalProgressController);
router.patch(
    '/:id',
    validateParams(goalIdParamSchema),
    validateBody(updateGoalBodySchema),
    updateGoalController,
);
router.delete('/:id', validateParams(goalIdParamSchema), deleteGoalController);

export default router;
