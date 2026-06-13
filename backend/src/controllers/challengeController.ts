import { Response } from 'express';
import { AuthRequest } from '../middlewares/authMiddleware';
import { successRes, errorRes } from '../utils/response';
import { insertChallenge, insertParticipantAndLeaderboard, getLeaderboardEntries } from '../models/challengeModel';
import { dispatchNotification } from '../services/notificationService';
import pool from '../config/db';

export const createChallenge = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const creatorId = req.user?.id as string;
        const { title, description, start_date, end_date, goal_type, target_value } = req.body;

        if (!title || !start_date || !end_date || !goal_type || !target_value) {
            errorRes(res, 400, 'Missing required fields (title, start_date, end_date, goal_type, target_value)');
            return;
        }

        const challenge = await insertChallenge(
            creatorId, title, description || '', start_date, end_date, goal_type, target_value
        );
        
        // Automatically add the creator to the challenge
        await insertParticipantAndLeaderboard(challenge.id, creatorId);

        successRes(res, 201, { challenge }, 'Challenge created successfully');
    } catch (error: any) {
        // Catch your teammate's specific 30-day database constraint
        if (error.constraint === 'chk_challenge_duration') {
            errorRes(res, 400, 'A challenge cannot last longer than 30 days');
            return;
        }
        console.error('Create Challenge Error:', error);
        errorRes(res, 500, 'Internal server error');
    }
};

export const joinChallenge = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const userId = req.user?.id as string;
        const challengeId = req.params.id as string;

        const participant = await insertParticipantAndLeaderboard(challengeId, userId);

        const meta = await pool.query<{ creator_id: string; title: string; user_name: string }>(
            `SELECT c.creator_id, c.title, u.name AS user_name
             FROM challenges c, users u
             WHERE c.id = $1 AND u.id = $2;`,
            [challengeId, userId],
        );
        const row = meta.rows[0];
        if (row && row.creator_id && row.creator_id !== userId) {
            await dispatchNotification({
                userId: row.creator_id,
                type: 'CHALLENGE_UPDATE',
                title: 'New challenge participant',
                body: `${row.user_name} joined your challenge "${row.title}".`,
                data: { challenge_id: challengeId, participant_id: userId },
            });
        }

        successRes(res, 201, { participant }, 'Successfully joined the challenge');
    } catch (error: any) {
        // Postgres error code for violating a UNIQUE constraint (Primary Key on participants table)
        if (error.code === '23505') {
            errorRes(res, 409, 'You have already joined this challenge');
            return;
        }
        console.error('Join Challenge Error:', error);
        errorRes(res, 500, 'Internal server error');
    }
};

export const getLeaderboard = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const challengeId = req.params.id as string;

        const leaderboard = await getLeaderboardEntries(challengeId);
        successRes(res, 200, { leaderboard }, 'Leaderboard fetched successfully');
    } catch (error) {
        console.error('Get Leaderboard Error:', error);
        errorRes(res, 500, 'Internal server error');
    }
};