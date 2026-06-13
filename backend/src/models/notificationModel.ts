import pool from '../config/db';

export type NotificationType =
    | 'CHALLENGE_INVITE'
    | 'CHALLENGE_UPDATE'
    | 'FRIEND_REQUEST'
    | 'FRIEND_ACCEPTED'
    | 'ACHIEVEMENT_EARNED'
    | 'GOAL_REACHED'
    | 'WORKOUT_REMINDER'
    | 'SOCIAL_REACTION'
    | 'SYSTEM';

export interface Notification {
    id: string;
    user_id: string;
    type: NotificationType;
    title: string;
    body: string | null;
    data: Record<string, unknown> | null;
    read_at: Date | null;
    sent_at: Date;
    created_at: Date;
}

export const insertNotification = async (
    userId: string,
    type: NotificationType,
    title: string,
    body: string | null,
    data: Record<string, unknown> | null,
): Promise<Notification> => {
    const query = `
        INSERT INTO notifications (user_id, type, title, body, data)
        VALUES ($1, $2, $3, $4, $5)
        RETURNING *;
    `;
    const result = await pool.query<Notification>(query, [
        userId,
        type,
        title,
        body,
        data ? JSON.stringify(data) : null,
    ]);
    return result.rows[0]!;
};

export const getNotificationsByUser = async (
    userId: string,
    limit: number,
    offset: number,
    unreadOnly: boolean,
): Promise<Notification[]> => {
    const query = `
        SELECT * FROM notifications
        WHERE user_id = $1
          ${unreadOnly ? 'AND read_at IS NULL' : ''}
        ORDER BY created_at DESC
        LIMIT $2 OFFSET $3;
    `;
    const result = await pool.query<Notification>(query, [userId, limit, offset]);
    return result.rows;
};

export const getUnreadCount = async (userId: string): Promise<number> => {
    const query = `SELECT COUNT(*)::int AS count FROM notifications WHERE user_id = $1 AND read_at IS NULL;`;
    const result = await pool.query<{ count: number }>(query, [userId]);
    return result.rows[0]?.count ?? 0;
};

export const markNotificationAsRead = async (
    notificationId: string,
    userId: string,
): Promise<Notification | null> => {
    const query = `
        UPDATE notifications
        SET read_at = NOW()
        WHERE id = $1 AND user_id = $2 AND read_at IS NULL
        RETURNING *;
    `;
    const result = await pool.query<Notification>(query, [notificationId, userId]);
    return result.rows[0] ?? null;
};

export const markAllNotificationsAsRead = async (userId: string): Promise<number> => {
    const query = `
        UPDATE notifications
        SET read_at = NOW()
        WHERE user_id = $1 AND read_at IS NULL;
    `;
    const result = await pool.query(query, [userId]);
    return result.rowCount ?? 0;
};

export const deleteNotificationById = async (
    notificationId: string,
    userId: string,
): Promise<boolean> => {
    const query = `DELETE FROM notifications WHERE id = $1 AND user_id = $2;`;
    const result = await pool.query(query, [notificationId, userId]);
    return (result.rowCount ?? 0) > 0;
};
