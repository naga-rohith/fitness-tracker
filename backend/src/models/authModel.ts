import pool from '../config/db';
import { QueryResult } from 'pg';
import { User } from '../types'; // Assuming you set up the types file


export const getUserByEmail = async (email: string): Promise<User | null> => {
    const query = `SELECT * FROM users WHERE email = $1;`;
    const result: QueryResult<User> = await pool.query<User>(query, [email]);
    return result.rows[0] || null;
};

export const insertUser = async (name: string, email: string, passwordHash: string) => {
    const query = `
        INSERT INTO users (name, email, password_hash, auth_provider)
        VALUES ($1, $2, $3, 'LOCAL')
        RETURNING id, name, email, created_at;
    `;
    const result = await pool.query(query, [name, email, passwordHash]);
    return result.rows[0];
};

export const getUserByProviderId = async (providerId: string): Promise<User | null> => {
    const query = `SELECT * FROM users WHERE provider_id = $1;`;
    const result: QueryResult<User> = await pool.query<User>(query, [providerId]);
    return result.rows[0] || null;
};

export const updateLastLogin = async (userId: string): Promise<void> => {
    const query = `UPDATE users SET last_login = NOW() WHERE id = $1;`;
    await pool.query(query, [userId]);
};

export const insertRefreshToken = async (userId: string, token: string, expiresInDays: number = 7): Promise<void> => {
    const query = `
        INSERT INTO refresh_tokens (user_id, token, expires_at)
        VALUES ($1, $2, NOW() + INTERVAL '${expiresInDays} days');
    `;
    await pool.query(query, [userId, token]);
};

export const getRefreshToken = async (token: string) => {
    const query = `SELECT * FROM refresh_tokens WHERE token = $1;`;
    const result = await pool.query(query, [token]);
    return result.rows[0];
};

export const revokeRefreshToken = async (token: string): Promise<void> => {
    const query = `UPDATE refresh_tokens SET revoked_at = NOW() WHERE token = $1;`;
    await pool.query(query, [token]);
};

export const insertBlacklistToken = async (token: string, expiresAt: Date): Promise<void> => {
    const query = `
        INSERT INTO blacklisted_tokens (token, expires_at)
        VALUES ($1, $2);
    `;
    await pool.query(query, [token, expiresAt]);
};