import pool from '../config/db';

export type CriteriaType =
    | 'TOTAL_STEPS'
    | 'TOTAL_DISTANCE_M'
    | 'TOTAL_CALORIES'
    | 'WORKOUT_COUNT'
    | 'STREAK_DAYS'
    | 'FRIEND_COUNT'
    | 'CHALLENGES_JOINED'
    | 'WATER_DAYS';

export interface Badge {
    id: string;
    name: string;
    description: string;
    icon_url: string | null;
    criteria_type: CriteriaType | null;
    criteria_target: number | null;
    created_at: Date;
}

export interface UserAchievement {
    id: string;
    user_id: string;
    badge_id: string;
    earned_at: Date;
}

export interface UserAchievementWithBadge extends UserAchievement {
    badge: Badge;
}

export const getAllBadges = async (): Promise<Badge[]> => {
    const result = await pool.query<Badge>(
        `SELECT * FROM badges ORDER BY criteria_type ASC, criteria_target ASC NULLS LAST;`,
    );
    return result.rows;
};

export const getBadgeById = async (badgeId: string): Promise<Badge | null> => {
    const result = await pool.query<Badge>(`SELECT * FROM badges WHERE id = $1;`, [badgeId]);
    return result.rows[0] ?? null;
};

export const insertBadge = async (
    name: string,
    description: string,
    iconUrl: string | null,
    criteriaType: CriteriaType,
    criteriaTarget: number,
): Promise<Badge> => {
    const result = await pool.query<Badge>(
        `INSERT INTO badges (name, description, icon_url, criteria_type, criteria_target)
         VALUES ($1, $2, $3, $4, $5) RETURNING *;`,
        [name, description, iconUrl, criteriaType, criteriaTarget],
    );
    return result.rows[0]!;
};

export const getUserAchievements = async (
    userId: string,
): Promise<UserAchievementWithBadge[]> => {
    const query = `
        SELECT ua.id, ua.user_id, ua.badge_id, ua.earned_at,
               row_to_json(b) AS badge
        FROM user_achievements ua
        JOIN badges b ON b.id = ua.badge_id
        WHERE ua.user_id = $1
        ORDER BY ua.earned_at DESC;
    `;
    const result = await pool.query<UserAchievementWithBadge>(query, [userId]);
    return result.rows;
};

export const insertUserAchievement = async (
    userId: string,
    badgeId: string,
): Promise<UserAchievement | null> => {
    const query = `
        INSERT INTO user_achievements (user_id, badge_id)
        VALUES ($1, $2)
        ON CONFLICT (user_id, badge_id) DO NOTHING
        RETURNING *;
    `;
    const result = await pool.query<UserAchievement>(query, [userId, badgeId]);
    return result.rows[0] ?? null;
};

export const getUserStats = async (userId: string) => {
    const query = `
        SELECT
            (SELECT COALESCE(SUM(steps), 0)::int FROM daily_steps WHERE user_id = $1) AS total_steps,
            (SELECT COALESCE(SUM(distance_m), 0)::int FROM daily_steps WHERE user_id = $1) AS total_distance_m,
            (SELECT COALESCE(SUM(calories), 0)::int FROM daily_steps WHERE user_id = $1) AS total_calories,
            (SELECT COUNT(*)::int FROM activities WHERE user_id = $1 AND ended_at IS NOT NULL) AS workout_count,
            (SELECT COUNT(*)::int FROM friendships
              WHERE (requester_id = $1 OR receiver_id = $1) AND status = 'ACCEPTED') AS friend_count,
            (SELECT COUNT(*)::int FROM challenge_participants WHERE user_id = $1) AS challenges_joined,
            (SELECT COUNT(*)::int FROM water_logs WHERE user_id = $1 AND ml >= 2000) AS water_days,
            (
                SELECT COALESCE(MAX(streak_len), 0)::int FROM (
                    SELECT COUNT(*) AS streak_len
                    FROM (
                        SELECT date,
                               date - (ROW_NUMBER() OVER (ORDER BY date))::int AS grp
                        FROM daily_steps
                        WHERE user_id = $1 AND steps > 0
                    ) s
                    GROUP BY grp
                ) t
            ) AS streak_days;
    `;
    const result = await pool.query<{
        total_steps: number;
        total_distance_m: number;
        total_calories: number;
        workout_count: number;
        friend_count: number;
        challenges_joined: number;
        water_days: number;
        streak_days: number;
    }>(query, [userId]);
    return (
        result.rows[0] ?? {
            total_steps: 0,
            total_distance_m: 0,
            total_calories: 0,
            workout_count: 0,
            friend_count: 0,
            challenges_joined: 0,
            water_days: 0,
            streak_days: 0,
        }
    );
};
