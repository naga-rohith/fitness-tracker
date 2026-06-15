import { Request, Response, NextFunction } from 'express';
import { ZodError, ZodSchema } from 'zod';
import { errorRes } from '../utils/response';

type Source = 'body' | 'query' | 'params';

/**
 * Generic Zod validator factory.
 *
 * IMPORTANT — Express 5 compatibility:
 * `req.query` (and to a lesser extent `req.params`) became getter-only
 * properties in Express 5, so a plain `req.query = parsed` assignment
 * silently throws and the request is rejected as "Invalid request payload".
 *
 * We use `Object.defineProperty` to overwrite the property descriptor itself
 * instead of going through the (non-existent) setter. That keeps the existing
 * controller pattern `req.query as unknown as MySchema` working unchanged.
 */
export const validate = (schema: ZodSchema<any>, source: Source = 'body') => {
    return (req: Request, res: Response, next: NextFunction): void => {
        try {
            const data = req[source];
            const parsed = schema.parse(data);
            Object.defineProperty(req, source, {
                value: parsed,
                writable: true,
                configurable: true,
                enumerable: true,
            });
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
            console.error('[validate] Unexpected error:', error);
            errorRes(res, 400, 'Invalid request payload');
        }
    };
};

export const validateBody = (schema: ZodSchema<any>) => validate(schema, 'body');
export const validateQuery = (schema: ZodSchema<any>) => validate(schema, 'query');
export const validateParams = (schema: ZodSchema<any>) => validate(schema, 'params');
