export type UserRole = 'USER' | 'TRAINER' | 'PROVIDER' | 'ADMIN';
export type Sex = 'MALE' | 'FEMALE' | 'OTHER' | 'PREFER_NOT_TO_SAY';
export type ProfileVisibility = 'PUBLIC' | 'FRIENDS' | 'PRIVATE';

export interface AuthUser {
  id: string;
  email?: string;
  name: string;
  role: UserRole;
}

export interface LoginResponse {
  accessToken: string;
  refreshToken: string;
  user: AuthUser;
}

export interface RegisterResponse {
  user: {
    id: string;
    name: string;
    email: string;
    created_at: string;
  };
}

export interface RefreshResponse {
  accessToken: string;
  refreshToken: string;
}

export type AuthStatus = 'unauthenticated' | 'authenticated' | 'loading';
