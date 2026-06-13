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
const app: Application = express();


app.use(express.json());
app.use(cors());
app.use(helmet());

// Health Check Route
app.get('/health', (req: Request, res: Response) => {
    res.status(200).json({ status: 'success', message: 'API is running' });
});

app.use('/api/auth',authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/health', healthRoutes);
app.use('/api/integrations', integrationRoutes);
app.use('/api/workouts', workoutRoutes);
app.use('/api/challenges', challengeRoutes);
app.use('/api/social', socialRoutes);
app.use('/api/activities', activityRoutes);

export default app;