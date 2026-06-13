import { Request, Response, NextFunction } from 'express';
import { ZodError } from 'zod';
import { AppError } from '../utils/errors';
import { errorRes } from '../utils/response';

export const notFoundHandler = (req: Request, res: Response, _next: NextFunction): void => {
    errorRes(res, 404, `Endpoint ${req.method} ${req.originalUrl} not found`);
};

export const globalErrorHandler = (
    err: Error,
    req: Request,
    res: Response,
    _next: NextFunction,
): void => {
    if (res.headersSent) {
        return;
    }

    if (err instanceof AppError) {
        errorRes(res, err.statusCode, err.message, err.details);
        return;
    }

    if (err instanceof ZodError) {
        const issues = err.issues.map((i) => ({ path: i.path.join('.'), message: i.message }));
        errorRes(res, 400, 'Validation failed', issues);
        return;
    }

    const pgErr = err as { code?: string; constraint?: string };
    if (pgErr.code === '23505') {
        errorRes(res, 409, 'Resource already exists', { constraint: pgErr.constraint });
        return;
    }
    if (pgErr.code === '23503') {
        errorRes(res, 400, 'Referenced resource does not exist', { constraint: pgErr.constraint });
        return;
    }
    if (pgErr.code === '23514') {
        errorRes(res, 400, 'Constraint violation', { constraint: pgErr.constraint });
        return;
    }

    console.error('[Unhandled Error]', err);
    errorRes(res, 500, 'Internal server error');
};
