import pool from '../config/db';

export const insertTrainer = async (name: string, email: string, passwordHash: string) => {
    const query = `
        INSERT INTO users (name, email, password_hash, role, auth_provider)
        VALUES ($1, $2, $3, 'TRAINER', 'LOCAL')
        RETURNING id, name, email, role, created_at;
    `;
    const result = await pool.query(query, [name, email, passwordHash]);
    return result.rows[0];
};

// Reusing this check from auth to prevent duplicates
export const getUserByEmail = async (email: string) => {
    const query = `SELECT * FROM users WHERE email = $1;`;
    const result = await pool.query(query, [email]);
    return result.rows[0];
};