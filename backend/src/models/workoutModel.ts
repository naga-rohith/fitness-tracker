import pool from '../config/db';

export const getAllExercises = async () => {
    const query = `
        SELECT id, name, category, target_muscle_group 
        FROM exercises 
        ORDER BY name ASC;
    `;
    const result = await pool.query(query);
    return result.rows;
};