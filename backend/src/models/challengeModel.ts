import pool from '../config/db';

export const insertChallenge = async (
    creatorId: string, 
    title: string, 
    description: string, 
    startDate: string, 
    endDate: string,
    goalType: string,
    targetValue: number
) => {
    const query = `
        INSERT INTO challenges (creator_id, title, description, start_date, end_date, goal_type, target_value)
        VALUES ($1, $2, $3, $4, $5, $6, $7)
        RETURNING *;
    `;
    const result = await pool.query(query, [creatorId, title, description, startDate, endDate, goalType, targetValue]);
    return result.rows[0];
};

export const insertParticipantAndLeaderboard = async (challengeId: string, userId: string) => {
    const client = await pool.connect();
    try {
        await client.query('BEGIN'); // Start transaction

        // 1. Add them as a participant
        const participantQuery = `
            INSERT INTO challenge_participants (challenge_id, user_id, progress_value)
            VALUES ($1, $2, 0)
            RETURNING *;
        `;
        const participantRes = await client.query(participantQuery, [challengeId, userId]);

        // 2. Initialize them on the leaderboard (giving them a default bottom rank for now)
        const leaderboardQuery = `
            INSERT INTO leaderboard_entries (challenge_id, user_id, rank, score)
            VALUES ($1, $2, (SELECT COALESCE(MAX(rank), 0) + 1 FROM leaderboard_entries WHERE challenge_id = $1), 0)
            RETURNING *;
        `;
        await client.query(leaderboardQuery, [challengeId, userId]);

        await client.query('COMMIT'); // Save both actions
        return participantRes.rows[0];
    } catch (error) {
        await client.query('ROLLBACK'); // Undo if anything fails
        throw error;
    } finally {
        client.release();
    }
};

export const getLeaderboardEntries = async (challengeId: string) => {
    // Queries your dedicated leaderboard_entries table, joined with users to get names
    const query = `
        SELECT 
            l.user_id, 
            u.name, 
            l.rank, 
            l.score, 
            l.updated_at
        FROM leaderboard_entries l
        JOIN users u ON u.id = l.user_id
        WHERE l.challenge_id = $1
        ORDER BY l.rank ASC, l.score DESC; 
    `;
    const result = await pool.query(query, [challengeId]);
    return result.rows;
};