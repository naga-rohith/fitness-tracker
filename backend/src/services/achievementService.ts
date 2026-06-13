import {
    getAllBadges,
    insertUserAchievement,
    getUserStats,
    Badge,
    CriteriaType,
} from '../models/achievementModel';
import { dispatchNotification } from './notificationService';
import pool from '../config/db';

const statKeyForCriteria = (criteria: CriteriaType): keyof Awaited<ReturnType<typeof getUserStats>> => {
    switch (criteria) {
        case 'TOTAL_STEPS':
            return 'total_steps';
        case 'TOTAL_DISTANCE_M':
            return 'total_distance_m';
        case 'TOTAL_CALORIES':
            return 'total_calories';
        case 'WORKOUT_COUNT':
            return 'workout_count';
        case 'FRIEND_COUNT':
            return 'friend_count';
        case 'CHALLENGES_JOINED':
            return 'challenges_joined';
        case 'WATER_DAYS':
            return 'water_days';
        case 'STREAK_DAYS':
            return 'streak_days';
    }
};

export const evaluateUserAchievements = async (userId: string): Promise<Badge[]> => {
    try {
        const [badges, stats, alreadyEarnedRes] = await Promise.all([
            getAllBadges(),
            getUserStats(userId),
            pool.query<{ badge_id: string }>(
                `SELECT badge_id FROM user_achievements WHERE user_id = $1;`,
                [userId],
            ),
        ]);

        const alreadyEarned = new Set(alreadyEarnedRes.rows.map((r) => r.badge_id));
        const newlyEarned: Badge[] = [];

        for (const badge of badges) {
            if (alreadyEarned.has(badge.id)) continue;
            if (!badge.criteria_type || badge.criteria_target === null) continue;

            const statKey = statKeyForCriteria(badge.criteria_type as CriteriaType);
            const currentValue = stats[statKey] ?? 0;

            if (currentValue >= badge.criteria_target) {
                const inserted = await insertUserAchievement(userId, badge.id);
                if (inserted) {
                    newlyEarned.push(badge);
                    await dispatchNotification({
                        userId,
                        type: 'ACHIEVEMENT_EARNED',
                        title: `Achievement unlocked: ${badge.name}`,
                        body: badge.description,
                        data: {
                            badge_id: badge.id,
                            badge_name: badge.name,
                            icon_url: badge.icon_url,
                            criteria_type: badge.criteria_type,
                            criteria_target: badge.criteria_target,
                        },
                    });
                }
            }
        }

        return newlyEarned;
    } catch (error) {
        console.error('[achievementService] evaluate failed:', error);
        return [];
    }
};
