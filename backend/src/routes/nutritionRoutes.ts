import { Router } from 'express';
import { verifyToken } from '../middlewares/authMiddleware';
import { validateBody, validateQuery, validateParams } from '../middlewares/validateMiddleware';
import {
    searchFoodsQuerySchema,
    createFoodBodySchema,
    logMealBodySchema,
    dateQuerySchema,
    logIdParamSchema,
} from '../schemas/nutrition.schema';
import {
    searchFoodsController,
    createFood,
    logMeal,
    getDailyLogs,
    getDailySummaryController,
    deleteLog,
} from '../controllers/nutritionController';

const router = Router();
router.use(verifyToken);

router.get('/foods', validateQuery(searchFoodsQuerySchema), searchFoodsController);
router.post('/foods', validateBody(createFoodBodySchema), createFood);

router.post('/logs', validateBody(logMealBodySchema), logMeal);
router.get('/logs', validateQuery(dateQuerySchema), getDailyLogs);
router.delete('/logs/:id', validateParams(logIdParamSchema), deleteLog);

router.get('/summary', validateQuery(dateQuerySchema), getDailySummaryController);

export default router;
