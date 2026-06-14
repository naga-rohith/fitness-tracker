import { Router } from 'express';
import { verifyToken } from '../middlewares/authMiddleware';
import { requireRole } from '../middlewares/rbacMiddleware';
import { validateBody, validateParams, validateQuery } from '../middlewares/validateMiddleware';
import {
    requestConnectionBodySchema,
    updateConnectionStatusBodySchema,
    connectionIdParamSchema,
    feedbackBodySchema,
    feedbackQuerySchema,
} from '../schemas/trainer.schema';
import {
    requestConnection,
    updateConnection,
    listClients,
    listMyProfessionals,
    addFeedback,
    listFeedback,
    dashboardSummary,
} from '../controllers/trainerController';

const router = Router();
router.use(verifyToken);

// Sprint 2 — role-aware dashboard widget for trainer / provider / admin
router.get(
    '/dashboard-summary',
    requireRole(['TRAINER', 'PROVIDER', 'ADMIN']),
    dashboardSummary,
);

router.post('/connections/request', validateBody(requestConnectionBodySchema), requestConnection);
router.patch(
    '/connections/:id/status',
    validateParams(connectionIdParamSchema),
    validateBody(updateConnectionStatusBodySchema),
    updateConnection,
);

router.get('/clients', requireRole(['TRAINER', 'PROVIDER', 'ADMIN']), listClients);
router.get('/professionals', listMyProfessionals);

router.post(
    '/feedback',
    requireRole(['TRAINER', 'PROVIDER', 'ADMIN']),
    validateBody(feedbackBodySchema),
    addFeedback,
);
router.get('/feedback', validateQuery(feedbackQuerySchema), listFeedback);

export default router;
