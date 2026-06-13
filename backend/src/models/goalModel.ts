import pool from '../config/db';

export type GoalType = 'STEPS' | 'DISTANCE' | 'CALORIES' | 'ACTIVE_MIN' | 'WORKOUTS';
export type GoalPeriod = 'DAILY' | 'WEEKLY' | 'MONTHLY';

export interface Goal {
    id: string;
    user_id: string;
    assigned_by: string | null;
    type: GoalType;
    target: number;
    period: GoalPeriod;
    active: boolean;
    created_at: Date;
}

export interface GoalProgress {
    goal: Goal;
    current_value: number;
    percent: number;
    achieved: boolean;
    period_start: string;
    period_end: string;
}

export const insertGoal = async (
    userId: string,
    assignedBy: string | null,
    type: GoalType,
    target: number,
    period: GoalPeriod,
): Promise<Goal> => {
    const query = `
        INSERT INTO goals (user_id, assigned_by, type, target, period, active)
        VALUES ($1, $2, $3, $4, $5, true)
        RETURNING *;
    `;
    const result = await pool.query<Goal>(query, [userId, assignedBy, type, target, period]);
    return result.rows[0]!;
};

export const getActiveGoals = async (userId: string): Promise<Goal[]> => {
    const query = `
        SELECT * FROM goals
        WHERE user_id = $1 AND active = true
        ORDER BY created_at DESC;
    `;
    const result = await pool.query<Goal>(query, [userId]);
    return result.rows;
};

export const getGoalById = async (goalId: string, userId: string): Promise<Goal | null> => {
    const query = `SELECT * FROM goals WHERE id = $1 AND user_id = $2;`;
    const result = await pool.query<Goal>(query, [goalId, userId]);
    return result.rows[0] ?? null;
};

export const updateGoal = async (
    goalId: string,
    userId: string,
    updates: { target?: number; active?: boolean },
): Promise<Goal | null> => {
    const setClauses: string[] = [];
    const values: any[] = [];
    let idx = 1;

    if (updates.target !== undefined) {
        setClauses.push(`target = $${idx++}`);
        values.push(updates.target);
    }
    if (updates.active !== undefined) {
        setClauses.push(`active = $${idx++}`);
        values.push(updates.active);
    }
    if (setClauses.length === 0) {
        return getGoalById(goalId, userId);
    }

    values.push(goalId, userId);
    const query = `
        UPDATE goals SET ${setClauses.join(', ')}
        WHERE id = $${idx++} AND user_id = $${idx}
        RETURNING *;
    `;
    const result = await pool.query<Goal>(query, values);
    return result.rows[0] ?? null;
};

export const deactivateGoal = async (goalId: string, userId: string): Promise<boolean> => {
    const query = `UPDATE goals SET active = false WHERE id = $1 AND user_id = $2;`;
    const result = await pool.query(query, [goalId, userId]);
    return (result.rowCount ?? 0) > 0;
};

export const computeProgress = async (goal: Goal): Promise<GoalProgress> => {
    const periodSql = (() => {
        switch (goal.period) {
            case 'DAILY':
                return { start: `CURRENT_DATE`, end: `CURRENT_DATE` };
            case 'WEEKLY':
                return {
                    start: `DATE_TRUNC('week', CURRENT_DATE)::date`,
                    end: `(DATE_TRUNC('week', CURRENT_DATE) + INTERVAL '6 days')::date`,
                };
            case 'MONTHLY':
                return {
                    start: `DATE_TRUNC('month', CURRENT_DATE)::date`,
                    end: `(DATE_TRUNC('month', CURRENT_DATE) + INTERVAL '1 month - 1 day')::date`,
                };
        }
    })();

    let currentValue = 0;

    if (goal.type === 'WORKOUTS') {
        const q = `
            SELECT COUNT(*)::int AS c FROM activities
            WHERE user_id = $1
              AND ended_at IS NOT NULL
              AND started_at::date BETWEEN ${periodSql.start} AND ${periodSql.end};
        `;
        const r = await pool.query<{ c: number }>(q, [goal.user_id]);
        currentValue = r.rows[0]?.c ?? 0;
    } else {
        const column = (() => {
            switch (goal.type) {
                case 'STEPS':
                    return 'steps';
                case 'DISTANCE':
                    return 'distance_m';
                case 'CALORIES':
                    return 'calories';
                case 'ACTIVE_MIN':
                    return 'active_minutes';
            }
        })();
        const q = `
            SELECT COALESCE(SUM(${column}), 0)::int AS c FROM daily_steps
            WHERE user_id = $1
              AND date BETWEEN ${periodSql.start} AND ${periodSql.end};
        `;
        const r = await pool.query<{ c: number }>(q, [goal.user_id]);
        currentValue = r.rows[0]?.c ?? 0;
    }

    const percent = goal.target > 0 ? Math.min(100, (currentValue / goal.target) * 100) : 0;

    const dateRange = await pool.query<{ ps: string; pe: string }>(
        `SELECT ${periodSql.start}::text AS ps, ${periodSql.end}::text AS pe;`,
    );
    const periodStart = dateRange.rows[0]?.ps ?? '';
    const periodEnd = dateRange.rows[0]?.pe ?? '';

    return {
        goal,
        current_value: currentValue,
        percent: Math.round(percent * 100) / 100,
        achieved: currentValue >= goal.target,
        period_start: periodStart,
        period_end: periodEnd,
    };
};
