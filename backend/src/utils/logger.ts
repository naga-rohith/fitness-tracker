import winston from 'winston';
import Transport from 'winston-transport';
import pool from '../config/db';

interface AuditMeta {
    user_id?: string | null;
    method?: string;
    route?: string;
    status_code?: number;
    ip_address?: string;
    [key: string]: unknown;
}

class PgAuditTransport extends Transport {
    constructor(opts?: Transport.TransportStreamOptions) {
        super(opts);
    }

    log(info: any, callback: () => void): void {
        setImmediate(() => this.emit('logged', info));

        const { level, message, timestamp, ...meta } = info as {
            level: string;
            message: string;
            timestamp?: string;
            [key: string]: unknown;
        };

        const m = meta as AuditMeta;
        const userId = m.user_id ?? null;
        const method = m.method ?? null;
        const route = m.route ?? null;
        const statusCode = typeof m.status_code === 'number' ? m.status_code : null;
        const ipAddress = m.ip_address ?? null;

        const cleanMeta: Record<string, unknown> = { ...m };
        delete cleanMeta.user_id;
        delete cleanMeta.method;
        delete cleanMeta.route;
        delete cleanMeta.status_code;
        delete cleanMeta.ip_address;

        const query = `
            INSERT INTO audit_logs (level, message, user_id, method, route, status_code, ip_address, meta)
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8);
        `;

        pool
            .query(query, [
                level,
                message,
                userId,
                method,
                route,
                statusCode,
                ipAddress,
                JSON.stringify(cleanMeta),
            ])
            .catch((err: Error) => {
                console.error('[PgAuditTransport] Failed to write audit log:', err.message);
            });

        callback();
    }
}

const logger = winston.createLogger({
    level: process.env.LOG_LEVEL || 'info',
    format: winston.format.combine(
        winston.format.timestamp(),
        winston.format.errors({ stack: true }),
        winston.format.json(),
    ),
    transports: [
        new winston.transports.Console({
            format: winston.format.combine(
                winston.format.colorize(),
                winston.format.simple(),
            ),
        }),
        new PgAuditTransport({ level: 'info' }),
    ],
});

export default logger;
