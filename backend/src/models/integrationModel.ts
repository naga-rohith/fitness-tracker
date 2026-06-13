import pool from '../config/db';

export const insertDeviceRecord = async (userId: string, type: string, vendor: string, model: string) => {
    const query = `
        INSERT INTO devices (user_id, type, vendor, model, is_active)
        VALUES ($1, $2, $3, $4, true) RETURNING *;
    `;
    const result = await pool.query(query, [userId, type, vendor, model]);
    return result.rows[0];
};

export const deleteDeviceRecord = async (deviceId: string, userId: string) => {
    const query = `DELETE FROM devices WHERE id = $1 AND user_id = $2 RETURNING id;`;
    const result = await pool.query(query, [deviceId, userId]);
    return result.rows[0];
};