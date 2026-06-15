import express, { Application, Request, Response } from 'express';
import cors from 'cors';
import helmet from 'helmet';

import workoutRoutes from './routes/workoutRoutes';
import authRoutes from './routes/authRoutes';
import userRoutes from './routes/userRoutes';
import healthRoutes from './routes/healthRoutes';
import integrationRoutes from './routes/integrationRoutes';
import socialRoutes from './routes/socialRoutes';
import challengeRoutes from './routes/challengeRoutes';
import activityRoutes from './routes/activityRoutes';
import notificationRoutes from './routes/notificationRoutes';
import goalRoutes from './routes/goalRoutes';
import achievementRoutes from './routes/achievementRoutes';
import nutritionRoutes from './routes/nutritionRoutes';
import trainerRoutes from './routes/trainerRoutes';
import adminRoutes from './routes/adminRoutes';

import { auditLog } from './middlewares/auditLogMiddleware';
import { apiLimiter, authLimiter } from './middlewares/rateLimitMiddleware';
import { notFoundHandler, globalErrorHandler } from './middlewares/errorMiddleware';

const app: Application = express();

app.use(helmet());
app.use(cors());
app.use(express.json({ limit: '2mb' }));

app.set('trust proxy', 1);

app.use(auditLog);

app.get('/health', (_req: Request, res: Response) => {
    res.status(200).json({ status: 'success', message: 'API is running' });
});

app.use('/api', apiLimiter);

app.use('/api/auth', authLimiter, authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/health', healthRoutes);
app.use('/api/integrations', integrationRoutes);
app.use('/api/workouts', workoutRoutes);
app.use('/api/challenges', challengeRoutes);
app.use('/api/social', socialRoutes);
app.use('/api/activities', activityRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/goals', goalRoutes);
app.use('/api/achievements', achievementRoutes);
app.use('/api/nutrition', nutritionRoutes);
app.use('/api/trainer', trainerRoutes);
app.use('/api/admin', adminRoutes);

app.use(notFoundHandler);
app.use(globalErrorHandler);

export default app;