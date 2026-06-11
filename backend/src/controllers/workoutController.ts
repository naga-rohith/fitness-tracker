import { Request, Response } from 'express';
import { getAllExercises } from '../models/workoutModel';
import { successRes, errorRes } from '../utils/response';

export const getExercises = async (req: Request, res: Response): Promise<void> => {
    try {
        const exercises = await getAllExercises();
        successRes(res, 200, { exercises }, 'Exercises fetched successfully');
    } catch (error) {
        console.error('Fetch Exercises Error:', error);
        errorRes(res, 500, 'Internal server error');
    }
};