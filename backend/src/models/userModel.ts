import pool from '../config/db';
import { UserProfileDTO } from '../types';

export const getUserProfileById = async (userId: string) => {
    // Join the users table with the user_profiles table to get a complete picture
    const query = `
        SELECT 
            u.id, u.name, u.email, u.role, u.is_active, u.created_at as account_created,
            p.dob, p.sex, p.height_cm, p.weight_kg, p.resting_hr, p.max_hr, 
            p.timezone, p.profile_image, p.profile_visibility, p.updated_at
        FROM users u
        LEFT JOIN user_profiles p ON u.id = p.user_id
        WHERE u.id = $1 AND u.is_active = true;
    `;
    const result = await pool.query(query, [userId]);
    return result.rows[0] || null;
};

export const updateUserProfile = async (userId: string, data: UserProfileDTO) => {
    // UPSERT: Insert the profile. If it already exists, update it.
    const upsertQuery = `
        INSERT INTO user_profiles (
            user_id, dob, sex, height_cm, weight_kg,
            resting_hr, max_hr, timezone, profile_image, profile_visibility
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
        ON CONFLICT (user_id) DO UPDATE SET
            dob = EXCLUDED.dob,
            sex = EXCLUDED.sex,
            height_cm = EXCLUDED.height_cm,
            weight_kg = EXCLUDED.weight_kg,
            resting_hr = EXCLUDED.resting_hr,
            max_hr = EXCLUDED.max_hr,
            timezone = COALESCE(EXCLUDED.timezone, 'Asia/Kolkata'),
            profile_image = EXCLUDED.profile_image,
            profile_visibility = COALESCE(EXCLUDED.profile_visibility, 'PUBLIC'),
            updated_at = NOW();
    `;

    const values = [
        userId, data.dob, data.sex, data.height_cm, data.weight_kg,
        data.resting_hr, data.max_hr, data.timezone || 'Asia/Kolkata',
        data.profile_image, data.profile_visibility || 'PUBLIC'
    ];

    await pool.query(upsertQuery, values);

    // Re-fetch the joined profile so callers get the full shape (name, email,
    // role, created_at — all of which live on `users`, not `user_profiles`).
    // Without this, the response is missing those fields and any client that
    // mirrors it into its auth store will blow away the user's identity.
    return getUserProfileById(userId);
};

export const softDeleteUser = async (userId: string) => {
    // We never actually delete users (to preserve historical data), we just deactivate them
    const query = `UPDATE users SET is_active = false WHERE id = $1 RETURNING id;`;
    const result = await pool.query(query, [userId]);
    return result.rows[0];
};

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