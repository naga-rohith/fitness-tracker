import { Response } from 'express';
import { AuthRequest } from '../middlewares/authMiddleware';
import { successRes, errorRes } from '../utils/response';
import { checkExistingFriendship, insertFriendRequest, updateFriendshipStatus, getAcceptedFriends , getFriendActivityFeed, insertReaction, insertComment, insertFeedPost } from '../models/socialModel';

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

        // TypeScript is now 100% happy with these three variables
        const updated = await updateFriendshipStatus(requesterId, receiverId, status);
        
        if (!updated) {
            errorRes(res, 404, 'Pending friend request not found');
            return;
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
        successRes(res, 201, { reaction }, 'Reaction added');
    } catch (error: any) {
        // Catch duplicate composite key error from feed_reactions table
        if (error.code === '23505') {
            errorRes(res, 409, 'You have already reacted to this post');
            return;
        }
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