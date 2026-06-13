import pool from '../config/db';

export const checkExistingFriendship = async (userId1: string, userId2: string) => {
    const query = `
        SELECT * FROM friendships 
        WHERE (requester_id = $1 AND receiver_id = $2) 
           OR (requester_id = $2 AND receiver_id = $1);
    `;
    const result = await pool.query(query, [userId1, userId2]);
    return result.rows[0];
};

export const insertFriendRequest = async (requesterId: string, receiverId: string) => {
    const query = `
        INSERT INTO friendships (requester_id, receiver_id, status)
        VALUES ($1, $2, 'PENDING')
        RETURNING *;
    `;
    const result = await pool.query(query, [requesterId, receiverId]);
    return result.rows[0];
};

export const updateFriendshipStatus = async (requesterId: string, receiverId: string, status: 'ACCEPTED' | 'REJECTED') => {
    const query = `
        UPDATE friendships 
        SET status = $1, updated_at = NOW()
        WHERE requester_id = $2 AND receiver_id = $3
        RETURNING *;
    `;
    const result = await pool.query(query, [status, requesterId, receiverId]);
    return result.rows[0];
};

export const getAcceptedFriends = async (userId: string) => {
    // This query joins the users table to get the actual names of the friends, 
    // checking both sides of the friendship (whether they sent or received the request)
    const query = `
        SELECT 
            u.id, u.name, u.email, f.created_at as friends_since
        FROM friendships f
        JOIN users u ON 
            (u.id = f.requester_id AND f.receiver_id = $1) OR 
            (u.id = f.receiver_id AND f.requester_id = $1)
        WHERE f.status = 'ACCEPTED';
    `;
    const result = await pool.query(query, [userId]);
    return result.rows;
};



// --- Add these below your existing friend functions in social.model.ts ---

export const getFriendActivityFeed = async (userId: string, limit: number = 10, offset: number = 0) => {
    // Fetches feed items for the user's accepted friends
    const query = `
        SELECT 
            af.id as feed_id, af.activity_id, af.visibility, af.caption, 
            af.reactions_count, af.comments_count, af.created_at,
            u.id as author_id, u.name as author_name
        FROM activity_feed af
        JOIN users u ON u.id = af.user_id
        WHERE af.user_id IN (
            SELECT CASE 
                WHEN requester_id = $1 THEN receiver_id 
                ELSE requester_id 
            END
            FROM friendships 
            WHERE (requester_id = $1 OR receiver_id = $1) AND status = 'ACCEPTED'
        )
        ORDER BY af.created_at DESC
        LIMIT $2 OFFSET $3;
    `;
    const result = await pool.query(query, [userId, limit, offset]);
    return result.rows;
};

export const insertReaction = async (feedId: string, userId: string, reactionType: string) => {
    const client = await pool.connect();
    try {
        await client.query('BEGIN');

        // Upsert: if user already reacted, switch the reaction type instead of failing
        const insertQuery = `
            INSERT INTO feed_reactions (feed_id, user_id, type)
            VALUES ($1, $2, $3)
            ON CONFLICT (feed_id, user_id) DO UPDATE SET type = EXCLUDED.type
            RETURNING *, (xmax = 0) AS inserted;
        `;
        const reactionResult = await client.query(insertQuery, [feedId, userId, reactionType]);
        const row = reactionResult.rows[0];
        const wasInsert = row?.inserted === true;

        if (wasInsert) {
            const updateQuery = `
                UPDATE activity_feed 
                SET reactions_count = reactions_count + 1 
                WHERE id = $1;
            `;
            await client.query(updateQuery, [feedId]);
        }

        await client.query('COMMIT');
        return row;
    } catch (error) {
        await client.query('ROLLBACK');
        throw error;
    } finally {
        client.release();
    }
};

export const getFeedPostAuthor = async (feedId: string): Promise<string | null> => {
    const result = await pool.query<{ user_id: string }>(
        `SELECT user_id FROM activity_feed WHERE id = $1;`,
        [feedId],
    );
    return result.rows[0]?.user_id ?? null;
};

export const insertComment = async (feedId: string, userId: string, body: string) => {
    const client = await pool.connect();
    try {
        await client.query('BEGIN');

        // 1. Insert the comment
        const insertQuery = `
            INSERT INTO feed_comments (feed_id, user_id, body)
            VALUES ($1, $2, $3) RETURNING *;
        `;
        const commentResult = await client.query(insertQuery, [feedId, userId, body]);

        // 2. Increment the comments_count
        const updateQuery = `
            UPDATE activity_feed 
            SET comments_count = comments_count + 1 
            WHERE id = $1;
        `;
        await client.query(updateQuery, [feedId]);

        await client.query('COMMIT');
        return commentResult.rows[0];
    } catch (error) {
        await client.query('ROLLBACK');
        throw error;
    } finally {
        client.release();
    }
};

export const insertFeedPost = async (userId: string, activityId: string | null, visibility: string, caption: string) => {
    const query = `
        INSERT INTO activity_feed (user_id, activity_id, visibility, caption)
        VALUES ($1, $2, $3, $4) RETURNING *;
    `;
    const result = await pool.query(query, [userId, activityId, visibility, caption]);
    return result.rows[0];
};