import { Request, Response } from 'express';
import { getAllExercises, insertCompletedSet, insertPlanAssignment, insertWorkoutPlan } from '../models/workoutModel';
import { successRes, errorRes } from '../utils/response';
import { AuthRequest } from '../middlewares/authMiddleware';

export const getExercises = async (req: Request, res: Response): Promise<void> => {
    try {
        const exercises = await getAllExercises();
        successRes(res, 200, { exercises }, 'Exercises fetched successfully');
    } catch (error) {
        console.error('Fetch Exercises Error:', error);
        errorRes(res, 500, 'Internal server error');
    }
};

export const createPlan = async (req: Request, res: Response): Promise<void> => {
    try {
        const { creator_id, title, description, exercises } = req.body;
        
        if (!title || !exercises || exercises.length === 0) {
            errorRes(res, 400, 'Title and at least one exercise are required');
            return;
        }

        const planId = await insertWorkoutPlan(creator_id, title, description, exercises);
        successRes(res, 201, { plan_id: planId }, 'Workout plan created successfully');
    } catch (error) {
        console.error('Create Plan Error:', error);
        errorRes(res, 500, 'Failed to create workout plan');
    }
};

export const assignPlan = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const { user_id, plan_id, start_date, end_date } = req.body;
        
        // Safety check: ensure the token payload exists
        if (!req.user || !req.user.id) {
            errorRes(res, 401, 'Unauthorized: User context missing');
            return;
        }

        // Extract the ID of the trainer/admin from the JWT payload
        const assigned_by = req.user.id; 

        // Pass assigned_by into the model
        const assignment = await insertPlanAssignment(user_id, plan_id, assigned_by, start_date, end_date);
        
        successRes(res, 201, { assignment }, 'Plan assigned successfully');
    } catch (error) {
        console.error('Assign Plan Error:', error);
        errorRes(res, 500, 'Failed to assign plan');
    }
};

export const completeSet = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const { user_id, plan_id, exercise_id, actual_reps, actual_weight } = req.body;

        const loggedSet = await insertCompletedSet(user_id, plan_id, exercise_id, actual_reps, actual_weight);
        successRes(res, 201, { loggedSet }, 'Set recorded successfully');
    } catch (error) {
        console.error('Complete Set Error:', error);
        errorRes(res, 500, 'Failed to log set');
    }
};