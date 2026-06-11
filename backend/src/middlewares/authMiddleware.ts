import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { errorRes } from '../utils/response'; // Assuming this is a custom utility

// Extend the Express Request type so TypeScript knows req.user exists
export interface AuthRequest extends Request {
    user?: any; 
}

export const verifyToken = (req: AuthRequest, res: Response, next: NextFunction): void => {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        errorRes(res, 401, 'Unauthorized: No token provided');
        return;
    }

    // Split the header to grab the token portion
    const token = authHeader.split(' ')[1];

    // ADD THIS GUARD: Check if the token string actually exists
    if (!token) {
        errorRes(res, 401, 'Unauthorized: Malformed token');
        return;
    }

    try {
        // Now TypeScript knows 'token' is safely a string
        const decoded = jwt.verify(token, process.env.JWT_SECRET as string);
        req.user = decoded; // Attach the decoded user payload to the request
        next(); // Move to the next middleware or controller
    } catch (error) {
        errorRes(res, 403, 'Forbidden: Invalid or expired token');
    }
};