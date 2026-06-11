import pool from '../config/db';

export const getUserByEmail = async (email: string) => {
    const query = `SELECT * FROM users WHERE email = $1;`;
    const result = await pool.query(query, [email]);
    return result.rows[0];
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