import { Request, Response } from 'express';
import bcrypt from 'bcrypt';
import { insertTrainer, getUserByEmail } from '../models/userModel';
import { successRes, errorRes } from '../utils/response';

export const createTrainer = async (req: Request, res: Response): Promise<void> => {
    try {
        const { name, email, password } = req.body;

        if (!name || !email || !password) {
            errorRes(res, 400, 'Name, email, and password are required');
            return;
        }

        const existingUser = await getUserByEmail(email);
        if (existingUser) {
            errorRes(res, 409, 'Email is already registered');
            return;
        }

        // Hash the trainer's password
        const saltRounds = 10;
        const passwordHash = await bcrypt.hash(password, saltRounds);

        // Insert into DB with TRAINER role
        const newTrainer = await insertTrainer(name, email, passwordHash);

        successRes(res, 201, { trainer: newTrainer }, 'Trainer account created successfully');
    } catch (error) {
        console.error('Create Trainer Error:', error);
        errorRes(res, 500, 'Failed to create trainer account');
    }
};