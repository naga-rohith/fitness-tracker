import { Request, Response, NextFunction } from 'express';
import logger from '../utils/logger';
import { AuthRequest } from './authMiddleware';

const SKIP_PATHS = new Set<string>(['/health', '/favicon.ico']);

export const auditLog = (req: Request, res: Response, next: NextFunction): void => {
    if (SKIP_PATHS.has(req.path)) {
        next();
        return;
    }

    const startTime = Date.now();

    res.on('finish', () => {
        try {
            const authReq = req as AuthRequest;
            const userId: string | null = authReq.user?.id ?? null;
            const durationMs = Date.now() - startTime;

            const level =
                res.statusCode >= 500
                    ? 'error'
                    : res.statusCode >= 400
                      ? 'warn'
                      : 'info';

            const ip =
                (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() ||
                req.socket.remoteAddress ||
                'unknown';

            logger.log(level, `${req.method} ${req.originalUrl} ${res.statusCode}`, {
                user_id: userId,
                method: req.method,
                route: req.originalUrl,
                status_code: res.statusCode,
                ip_address: ip.slice(0, 45),
                duration_ms: durationMs,
                user_agent: req.headers['user-agent'],
            });
        } catch (err) {
            console.error('[auditLog] failed:', err);
        }
    });

    next();
};
