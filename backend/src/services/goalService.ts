import { getActiveGoals, computeProgress, GoalProgress } from '../models/goalModel';
import { dispatchNotification } from './notificationService';
import pool from '../config/db';

const RECENT_NOTIFY_WINDOW_HOURS = 24;

const wasRecentlyNotified = async (userId: string, goalId: string): Promise<boolean> => {
    const query = `
        SELECT 1 FROM notifications
        WHERE user_id = $1
          AND type = 'GOAL_REACHED'
          AND data->>'goal_id' = $2
          AND created_at >= NOW() - ($3 || ' hours')::interval
        LIMIT 1;
    `;
    const result = await pool.query(query, [userId, goalId, RECENT_NOTIFY_WINDOW_HOURS]);
    return result.rows.length > 0;
};

export const checkGoalProgress = async (userId: string): Promise<GoalProgress[]> => {
    try {
        const goals = await getActiveGoals(userId);
        const results: GoalProgress[] = [];

        for (const goal of goals) {
            const progress = await computeProgress(goal);
            results.push(progress);

            if (progress.achieved) {
                const alreadyNotified = await wasRecentlyNotified(userId, goal.id);
                if (!alreadyNotified) {
                    await dispatchNotification({
                        userId,
                        type: 'GOAL_REACHED',
                        title: `${goal.period} ${goal.type.replace('_', ' ')} goal reached!`,
                        body: `You hit your target of ${goal.target} ${goal.type.toLowerCase()}. Keep it up!`,
                        data: {
                            goal_id: goal.id,
                            goal_type: goal.type,
                            period: goal.period,
                            target: goal.target,
                            current_value: progress.current_value,
                        },
                    });
                }
            }
        }

        return results;
    } catch (error) {
        console.error('[goalService] checkGoalProgress failed:', error);
        return [];
    }
};
