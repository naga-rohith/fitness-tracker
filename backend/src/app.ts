import express, { Application, Request, Response } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import workoutRoutes from './routes/workoutRoutes';
import authRoutes from './routes/authRoutes'
const app: Application = express();

// Global Middlewares
app.use(express.json()); // Parses incoming JSON payloads
app.use(cors());         // Enables Cross-Origin Resource Sharing
app.use(helmet());       // Adds security headers

// Health Check Route
app.get('/health', (req: Request, res: Response) => {
    res.status(200).json({ status: 'success', message: 'API is running' });
});
// We will mount the Auth routes here later
// app.use('/api/auth', authRoutes);
app.use('/api/auth',authRoutes);


app.use('/api/workouts', workoutRoutes);
export default app;