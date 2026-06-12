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

export const insertWorkoutPlan = async (creatorId: string, title: string, description: string, exercises: any[]) => {
    const client = await pool.connect();
    try {
        await client.query('BEGIN');

        const planQuery = `
            INSERT INTO workout_plans (creator_id, title, description) 
            VALUES ($1, $2, $3) RETURNING id;
        `;
        const planResult = await client.query(planQuery, [creatorId, title, description]);
        const planId = planResult.rows[0].id;

        const exerciseQuery = `
            INSERT INTO workout_plan_exercises (plan_id, exercise_id, day_number, sets, reps)
            VALUES ($1, $2, $3, $4, $5);
        `;
        for (const ex of exercises) {
            await client.query(exerciseQuery, [planId, ex.exercise_id, ex.day_number, ex.sets, ex.reps]);
        }

        await client.query('COMMIT');
        return planId;
    } catch (error) {
        await client.query('ROLLBACK');
        throw error;
    } finally {
        client.release();
    }
};

// Add assignedBy as the 3rd parameter
export const insertPlanAssignment = async (userId: string, planId: string, assignedBy: string, startDate: string, endDate: string) => {
    const query = `
        INSERT INTO user_workout_assignments (user_id, plan_id, assigned_by, start_date, end_date)
        VALUES ($1, $2, $3, $4, $5) RETURNING *;
    `;
    // Add assignedBy to the parameterized array
    const result = await pool.query(query, [userId, planId, assignedBy, startDate, endDate]);
    return result.rows[0];
};

export const insertCompletedSet = async (userId: string, planId: string, exerciseId: string, reps: number, weight: number) => {
    const query = `
        INSERT INTO completed_workout_sets (user_id, plan_id, exercise_id, actual_reps, actual_weight)
        VALUES ($1, $2, $3, $4, $5) RETURNING *;
    `;
    const result = await pool.query(query, [userId, planId, exerciseId, reps, weight]);
    return result.rows[0];
};