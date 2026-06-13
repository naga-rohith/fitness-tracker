import { Request, Response, NextFunction } from 'express';
import { ZodError, ZodSchema } from 'zod';
import { errorRes } from '../utils/response';

type Source = 'body' | 'query' | 'params';

export const validate = (schema: ZodSchema<any>, source: Source = 'body') => {
    return (req: Request, res: Response, next: NextFunction): void => {
        try {
            const data = req[source];
            const parsed = schema.parse(data);
            (req as any)[source] = parsed;
            next();
        } catch (error) {
            if (error instanceof ZodError) {
                const issues = error.issues.map((issue) => ({
                    path: issue.path.join('.'),
                    message: issue.message,
                }));
                errorRes(res, 400, 'Validation failed', issues);
                return;
            }
            errorRes(res, 400, 'Invalid request payload');
        }
    };
};

export const validateBody = (schema: ZodSchema<any>) => validate(schema, 'body');
export const validateQuery = (schema: ZodSchema<any>) => validate(schema, 'query');
export const validateParams = (schema: ZodSchema<any>) => validate(schema, 'params');
