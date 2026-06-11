import { Response, NextFunction } from 'express';
import { AuthRequest } from './authMiddleware';
import { errorRes } from '../utils/response';

export const requireRole = (allowedRoles: string[]) => {
    return (req: AuthRequest, res: Response, next: NextFunction): void => {
        // req.user was set by verifyToken
        if (!req.user || !req.user.role) {
            errorRes(res, 403, 'Forbidden: Access denied');
            return;
        }

        if (!allowedRoles.includes(req.user.role)) {
            errorRes(res, 403, `Forbidden: Requires one of roles: ${allowedRoles.join(', ')}`);
            return;
        }

        next(); // User has the correct role, let them through
    };
};