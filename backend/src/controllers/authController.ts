import { Request, Response } from 'express';
import bcrypt from 'bcrypt';
import { insertUser, getUserByEmail } from '../models/authModel';
import { successRes, errorRes } from '../utils/response';

export const registerUser = async (req: Request, res: Response): Promise<void> => {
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

        const saltRounds = 10;
        const passwordHash = await bcrypt.hash(password, saltRounds);

        const newUser = await insertUser(name, email, passwordHash);

        successRes(res, 201, { user: newUser }, 'User registered successfully');
    } catch (error) {
        console.error('Registration Error:', error);
        errorRes(res, 500, 'Internal server error');
    }
};