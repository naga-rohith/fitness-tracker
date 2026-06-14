// ==========================================
// 1. DATABASE ENTITIES (Matches SQL Schema)
// ==========================================
export interface User {
    id: string;
    role: 'USER' | 'TRAINER' | 'PROVIDER' | 'ADMIN';
    name: string;
    email: string;
    password_hash: string;
    auth_provider: string;
    provider_id?: string;
    last_login?: Date;
    is_active: boolean;
    created_at: Date;
}

export interface Exercise {
    id: string;
    name: string;
    category: string;
    target_muscle_group: string;
}

// ==========================================
// 2. REQUEST PAYLOADS (Data Transfer Objects)
// ==========================================
export interface RegisterDTO {
    name: string;
    email: string;
    password?: string; // Optional for OAuth
}

export interface LoginDTO {
    email: string;
    password?: string;
}

export interface CreatePlanDTO {
    creator_id: string;
    title: string;
    description: string;
    exercises: Array<{
        exercise_id: string;
        day_number: number;
        sets: number;
        reps: number;
    }>;
}

// ==========================================
// 3. INTERNAL TYPES (JWT)
// ==========================================
export interface TokenPayload {
    id: string;
    role: 'USER' | 'TRAINER' | 'PROVIDER' | 'ADMIN';
}

export interface UserProfileDTO {
    dob?: string;
    sex?: 'MALE' | 'FEMALE' | 'OTHER' | 'PREFER_NOT_TO_SAY';
    height_cm?: number;
    weight_kg?: number;
    resting_hr?: number;
    max_hr?: number;
    timezone?: string;
    // `null` explicitly clears the photo (used by the "Remove photo" flow);
    // `undefined` leaves it as-is on partial updates.
    profile_image?: string | null;
    profile_visibility?: 'PUBLIC' | 'FRIENDS' | 'PRIVATE';
}

// ==========================================
// 4. PHASE-2 / PHASE-3 ENTITIES
// ==========================================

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

export type GoalType = 'STEPS' | 'DISTANCE' | 'CALORIES' | 'ACTIVE_MIN' | 'WORKOUTS';
export type GoalPeriod = 'DAILY' | 'WEEKLY' | 'MONTHLY';

export type CriteriaType =
    | 'TOTAL_STEPS'
    | 'TOTAL_DISTANCE_M'
    | 'TOTAL_CALORIES'
    | 'WORKOUT_COUNT'
    | 'STREAK_DAYS'
    | 'FRIEND_COUNT'
    | 'CHALLENGES_JOINED'
    | 'WATER_DAYS';

export type MealType = 'BREAKFAST' | 'LUNCH' | 'DINNER' | 'SNACK';

export type ConnectionType = 'TRAINER' | 'PROVIDER';
export type ConnectionStatus = 'PENDING' | 'ACTIVE' | 'REVOKED';