import { Response } from 'express';

export const successRes = (res: Response, statusCode: number, data: any, message?: string) => {
    return res.status(statusCode).json({ status: 'success', message, data });
};

export const errorRes = (res: Response, statusCode: number, message: string, error?: any) => {
    return res.status(statusCode).json({ status: 'error', message, error });
};