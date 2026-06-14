import type { ProfileVisibility, Sex, UserRole } from './auth.types';

export interface Profile {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  dob: string | null;
  sex: Sex | null;
  height_cm: number | null;
  weight_kg: number | null;
  resting_hr: number | null;
  max_hr: number | null;
  timezone: string | null;
  profile_image: string | null;
  profile_visibility: ProfileVisibility | null;
  created_at: string;
  updated_at: string;
}

export interface UserPreferences {
  theme: 'light' | 'dark' | 'system';
  palette: 'default' | 'forest' | 'ocean' | 'sunset';
  units: 'METRIC' | 'IMPERIAL';
  notification_prefs: Record<string, unknown>;
}

export function isOnboardingComplete(profile: Profile | null | undefined) {
  if (!profile) return false;
  return Boolean(profile.dob && profile.sex && profile.height_cm && profile.weight_kg);
}
