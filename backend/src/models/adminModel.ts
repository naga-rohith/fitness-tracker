import pool from '../config/db';

export interface AdminDashboardSummary {
    total_users: number;
    active_users_7d: number;
    total_activities: number;
    recent_signups: Array<{
        id: string;
        name: string;
        created_at: string;
    }>;
    audit_event_count_24h: number;
}

/**
 * Aggregates platform-wide health metrics for the admin dashboard widget.
 * Runs in two queries: one for the scalar counts, one for recent signups.
 *
 * Active = a user with at least one audit_logs row in the last 7 days.
 * (We avoid `last_login_at` because we don't store one.)
 */
export const getAdminDashboardSummary = async (): Promise<AdminDashboardSummary> => {
    const countsSql = `
        SELECT
            (SELECT COUNT(*)::int FROM users WHERE is_active = TRUE) AS total_users,
            (SELECT COUNT(DISTINCT user_id)::int FROM audit_logs
                WHERE user_id IS NOT NULL
                  AND created_at > NOW() - INTERVAL '7 days') AS active_users_7d,
            (SELECT COUNT(*)::int FROM activities) AS total_activities,
            (SELECT COUNT(*)::int FROM audit_logs
                WHERE created_at > NOW() - INTERVAL '24 hours') AS audit_event_count_24h;
    `;
    const counts = await pool.query<{
        total_users: number;
        active_users_7d: number;
        total_activities: number;
        audit_event_count_24h: number;
    }>(countsSql);

    const recentSql = `
        SELECT id, name, created_at
        FROM users
        WHERE is_active = TRUE
        ORDER BY created_at DESC
        LIMIT 5;
    `;
    const recent = await pool.query<{
        id: string;
        name: string;
        created_at: string;
    }>(recentSql);

    return {
        total_users: counts.rows[0]?.total_users ?? 0,
        active_users_7d: counts.rows[0]?.active_users_7d ?? 0,
        total_activities: counts.rows[0]?.total_activities ?? 0,
        audit_event_count_24h: counts.rows[0]?.audit_event_count_24h ?? 0,
        recent_signups: recent.rows,
    };
};
