import { Response } from 'express';
import { AuthRequest } from '../middlewares/authMiddleware';
import { successRes, errorRes } from '../utils/response';
import { checkExistingFriendship, insertFriendRequest, updateFriendshipStatus, getAcceptedFriends , getFriendActivityFeed, insertReaction, insertComment, insertFeedPost, getFeedPostAuthor } from '../models/socialModel';
import { dispatchNotification } from '../services/notificationService';
import pool from '../config/db';

const getUserName = async (userId: string): Promise<string> => {
    const r = await pool.query<{ name: string }>(`SELECT name FROM users WHERE id = $1;`, [userId]);
    return r.rows[0]?.name ?? 'A user';
};

export const sendFriendRequest = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const requesterId = req.user?.id;
        const { receiver_id } = req.body;

        if (!requesterId) {
            errorRes(res, 401, 'Unauthorized');
            return;
        }

        if (requesterId === receiver_id) {
            errorRes(res, 400, 'You cannot send a friend request to yourself');
            return;
        }

        const existing = await checkExistingFriendship(requesterId, receiver_id);
        if (existing) {
            errorRes(res, 409, `Friendship or request already exists with status: ${existing.status}`);
            return;
        }

        const request = await insertFriendRequest(requesterId, receiver_id);

        const requesterName = await getUserName(requesterId);
        await dispatchNotification({
            userId: receiver_id,
            type: 'FRIEND_REQUEST',
            title: 'New friend request',
            body: `${requesterName} wants to connect with you.`,
            data: { friendship_id: request.id, requester_id: requesterId },
        });

        successRes(res, 201, { request }, 'Friend request sent successfully');
    } catch (error) {
        console.error('Send Friend Request Error:', error);
        errorRes(res, 500, 'Internal server error');
    }
};

export const updateFriendStatus = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        // 1. Explicitly cast IDs as strings so TS stops worrying they might be undefined
        const receiverId = req.user?.id as string;
        const requesterId = req.params.id as string; 
        
        // 2. Explicitly cast status to the exact literal types the Model expects
        const status = req.body.status as 'ACCEPTED' | 'REJECTED'; 

        if (!receiverId) {
            errorRes(res, 401, 'Unauthorized');
            return;
        }

        if (status !== 'ACCEPTED' && status !== 'REJECTED') {
            errorRes(res, 400, 'Status must be ACCEPTED or REJECTED');
            return;
        }

        const updated = await updateFriendshipStatus(requesterId, receiverId, status);
        
        if (!updated) {
            errorRes(res, 404, 'Pending friend request not found');
            return;
        }

        if (status === 'ACCEPTED') {
            const receiverName = await getUserName(receiverId);
            await dispatchNotification({
                userId: requesterId,
                type: 'FRIEND_ACCEPTED',
                title: 'Friend request accepted',
                body: `${receiverName} accepted your friend request.`,
                data: { friendship_id: updated.id, friend_id: receiverId },
            });
        }

        successRes(res, 200, { friendship: updated }, `Friend request ${status.toLowerCase()}`);
    } catch (error) {
        console.error('Update Friend Status Error:', error);
        errorRes(res, 500, 'Internal server error');
    }
};

export const getMyFriends = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const userId = req.user?.id;

        if (!userId) {
            errorRes(res, 401, 'Unauthorized');
            return;
        }

        const friends = await getAcceptedFriends(userId);
        successRes(res, 200, { friends, count: friends.length }, 'Friends fetched successfully');
    } catch (error) {
        console.error('Fetch Friends Error:', error);
        errorRes(res, 500, 'Internal server error');
    }
};


export const getFeed = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const userId = req.user?.id as string;
        const page = parseInt(req.query.page as string) || 1;
        const limit = 10;
        const offset = (page - 1) * limit;

        const feed = await getFriendActivityFeed(userId, limit, offset);
        
        successRes(res, 200, { page, feed }, 'Activity feed fetched successfully');
    } catch (error) {
        console.error('Get Feed Error:', error);
        errorRes(res, 500, 'Internal server error');
    }
};

export const addReaction = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const userId = req.user?.id as string;
        const feedId = req.params.id as string;
        
        // Ensure this matches your reaction_type_enum in Postgres
        const type = req.body.type as string; 

        if (!type) {
            errorRes(res, 400, 'Reaction type is required');
            return;
        }

        const reaction = await insertReaction(feedId, userId, type);

        const authorId = await getFeedPostAuthor(feedId);
        if (authorId && authorId !== userId) {
            const reactorName = await getUserName(userId);
            await dispatchNotification({
                userId: authorId,
                type: 'SOCIAL_REACTION',
                title: 'New reaction on your post',
                body: `${reactorName} reacted ${type} on your post.`,
                data: { feed_id: feedId, reactor_id: userId, reaction_type: type },
            });
        }

        successRes(res, 201, { reaction }, 'Reaction added');
    } catch (error: any) {
        console.error('Add Reaction Error:', error);
        errorRes(res, 500, 'Internal server error');
    }
};

export const addComment = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const userId = req.user?.id as string;
        const feedId = req.params.id as string;
        
        // Changed to 'body' to match your DB column
        const { body } = req.body;

        if (!body || body.trim() === '') {
            errorRes(res, 400, 'Comment body is required');
            return;
        }

        const comment = await insertComment(feedId, userId, body);

        const authorId = await getFeedPostAuthor(feedId);
        if (authorId && authorId !== userId) {
            const commenterName = await getUserName(userId);
            const preview = body.length > 80 ? `${body.slice(0, 77)}...` : body;
            await dispatchNotification({
                userId: authorId,
                type: 'SOCIAL_REACTION',
                title: 'New comment on your post',
                body: `${commenterName}: ${preview}`,
                data: { feed_id: feedId, commenter_id: userId, comment_id: comment.id },
            });
        }

        successRes(res, 201, { comment }, 'Comment added');
    } catch (error) {
        console.error('Add Comment Error:', error);
        errorRes(res, 500, 'Internal server error');
    }
};

export const createPost = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const userId = req.user?.id as string;
        
        // Grab the data sent by the frontend
        const { activity_id, visibility, caption } = req.body;

        // Validation: A post must have text
        if (!caption || caption.trim() === '') {
            errorRes(res, 400, 'Caption is required');
            return;
        }

        // Set defaults if the frontend forgets to send them
        const postVisibility = visibility || 'FRIENDS';
        const linkedActivity = activity_id || null;

        // Save it to Neon
        const post = await insertFeedPost(userId, linkedActivity, postVisibility, caption);
        
        successRes(res, 201, { post }, 'Post published successfully');
    } catch (error) {
        console.error('Create Post Error:', error);
        errorRes(res, 500, 'Internal server error');
    }
};