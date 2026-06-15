import { Request, Response } from 'express';
import bcrypt from 'bcrypt';
import { insertTrainer, getUserByEmail, updateUserProfile, getUserProfileById } from '../models/userModel';
import { successRes, errorRes } from '../utils/response';
import { AuthRequest } from '../middlewares/authMiddleware';
import { UserProfileDTO } from '../types';
import { insertWeightLog } from '../models/healthModel';

export const createTrainer = async (req: Request, res: Response): Promise<void> => {
    try {
        const { name, email, password } = req.body;

        if (!name || !email || !password) {
            errorRes(res, 400, 'Name, email, and password are required');
            return;
        }

        const existingUser = await getUserByEmail(email);
        if (existingUser) {
            errorRes(res, 409, 'Email is already registered');
            return;
        }

        // Hash the trainer's password
        const saltRounds = 10;
        const passwordHash = await bcrypt.hash(password, saltRounds);

        // Insert into DB with TRAINER role
        const newTrainer = await insertTrainer(name, email, passwordHash);

        successRes(res, 201, { trainer: newTrainer }, 'Trainer account created successfully');
    } catch (error) {
        console.error('Create Trainer Error:', error);
        errorRes(res, 500, 'Failed to create trainer account');
    }
};

export const completeOnboarding = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const userId = req.user!.id;
        const profileData: UserProfileDTO = req.body;

        // Basic validation for onboarding requirements
        if (!profileData.dob || !profileData.sex || !profileData.height_cm || !profileData.weight_kg) {
            errorRes(res, 400, 'DOB, sex, height, and weight are required for onboarding');
            return;
        }

        const profile = await updateUserProfile(userId, profileData);

        // 🔥 Bonus feature: Automatically log their starting weight into the health tracking table!
        if (profileData.weight_kg) {
            await insertWeightLog(userId, profileData.weight_kg, undefined, 'APP');
        }

        successRes(res, 201, { profile }, 'Onboarding completed successfully');
    } catch (error) {
        console.error('Onboarding Error:', error);
        errorRes(res, 500, 'Failed to complete onboarding');
    }
};

export const getProfile = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const userId = req.user!.id;
        const profile = await getUserProfileById(userId);

        if (!profile) {
            errorRes(res, 404, 'User profile not found');
            return;
        }

        successRes(res, 200, { profile }, 'Profile fetched successfully');
    } catch (error) {
        console.error('Fetch Profile Error:', error);
        errorRes(res, 500, 'Failed to fetch profile');
    }
};

export const updateProfile = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const userId = req.user!.id;
        const updates: Partial<UserProfileDTO> = req.body;

        // 1. Fetch the existing profile
        const existingProfile = await getUserProfileById(userId);
        if (!existingProfile) {
            errorRes(res, 404, 'Profile not found. Please complete onboarding first.');
            return;
        }

        // 2. Merge existing data with the new updates (so we don't nullify missing fields)
        const mergedData: UserProfileDTO = {
            dob: updates.dob ?? existingProfile.dob,
            sex: updates.sex ?? existingProfile.sex,
            height_cm: updates.height_cm ?? existingProfile.height_cm,
            weight_kg: updates.weight_kg ?? existingProfile.weight_kg,
            resting_hr: updates.resting_hr ?? existingProfile.resting_hr,
            max_hr: updates.max_hr ?? existingProfile.max_hr,
            timezone: updates.timezone ?? existingProfile.timezone,
            profile_image: updates.profile_image ?? existingProfile.profile_image,
            profile_visibility: updates.profile_visibility ?? existingProfile.profile_visibility,
        };

        const updatedProfile = await updateUserProfile(userId, mergedData);

        // If they updated their weight, log it!
        if (updates.weight_kg) {
            await insertWeightLog(userId, updates.weight_kg, undefined, 'MANUAL');
        }

        successRes(res, 200, { profile: updatedProfile }, 'Profile updated successfully');
    } catch (error) {
        console.error('Update Profile Error:', error);
        errorRes(res, 500, 'Failed to update profile');
    }
};

export const uploadProfileImage = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const userId = req.user!.id;
        const { profile_image } = req.body as { profile_image?: string | null };

        // `null` / `''` / missing  →  user wants to REMOVE their photo.
        // Any other value must be either an http(s) URL or a base64 data URI.
        const isClearing =
            profile_image === null ||
            profile_image === undefined ||
            (typeof profile_image === 'string' && profile_image.trim() === '');

        if (
            !isClearing &&
            typeof profile_image === 'string' &&
            !profile_image.startsWith('http') &&
            !profile_image.startsWith('data:image')
        ) {
            errorRes(res, 400, 'Invalid format. Must be a valid HTTP URL or a Base64 image string');
            return;
        }

        // 1. Fetch the existing profile so we don't wipe out their data!
        const existingProfile = await getUserProfileById(userId);
        if (!existingProfile) {
            errorRes(res, 404, 'Profile not found. Please complete onboarding first.');
            return;
        }

        // 2. Merge the new image with the existing data
        const mergedData: UserProfileDTO = {
            dob: existingProfile.dob,
            sex: existingProfile.sex,
            height_cm: existingProfile.height_cm,
            weight_kg: existingProfile.weight_kg,
            resting_hr: existingProfile.resting_hr,
            max_hr: existingProfile.max_hr,
            timezone: existingProfile.timezone,
            profile_visibility: existingProfile.profile_visibility,
            profile_image: isClearing ? null : (profile_image as string),
        };

        // 3. Save to database
        const updatedProfile = await updateUserProfile(userId, mergedData);

        successRes(
            res,
            200,
            { profile: updatedProfile },
            isClearing ? 'Profile image removed' : 'Profile image updated successfully',
        );

    } catch (error) {
        console.error('Image Update Error:', error);
        errorRes(res, 500, 'Failed to update profile image');
    }
};