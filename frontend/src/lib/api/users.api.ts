import { api, unwrap } from './client';
import type { Profile, UserPreferences } from '@/types/user.types';

/**
 * Normalize whatever the backend returns into the `Profile` shape the
 * frontend reasons about. Two things to handle:
 *  - The `/users/me` query aliases `users.created_at` as `account_created`,
 *    while everywhere on the frontend we use `created_at`.
 *  - Defensive defaults so a partial row never crashes a render (e.g. when a
 *    fresh user has no `user_profiles` row yet, the LEFT JOIN returns null
 *    for every `p.*` column).
 */
/**
 * `dob` should always be a calendar date (`YYYY-MM-DD`). If the backend ever
 * hands us an ISO timestamp (legacy rows, future drift, whatever), trim it back
 * to the date part so `<input type="date">` and our date formatter both behave.
 */
function normalizeDob(value: unknown): string | null {
  if (typeof value !== 'string' || value.length === 0) return null;
  // Everything before a `T` (ISO timestamp) or a space is the calendar date.
  const datePart = value.split(/[T ]/)[0] ?? value;
  return /^\d{4}-\d{2}-\d{2}$/.test(datePart) ? datePart : value;
}

function normalizeProfile(raw: Record<string, unknown>): Profile {
  return {
    id: (raw.id as string) ?? '',
    name: (raw.name as string) ?? '',
    email: (raw.email as string) ?? '',
    role: (raw.role as Profile['role']) ?? 'USER',
    dob: normalizeDob(raw.dob),
    sex: (raw.sex as Profile['sex']) ?? null,
    height_cm: (raw.height_cm as number | null) ?? null,
    weight_kg: (raw.weight_kg as number | null) ?? null,
    resting_hr: (raw.resting_hr as number | null) ?? null,
    max_hr: (raw.max_hr as number | null) ?? null,
    timezone: (raw.timezone as string | null) ?? null,
    profile_image: (raw.profile_image as string | null) ?? null,
    profile_visibility:
      (raw.profile_visibility as Profile['profile_visibility']) ?? null,
    created_at:
      (raw.created_at as string) ??
      (raw.account_created as string) ??
      '',
    updated_at: (raw.updated_at as string) ?? '',
  };
}

export const usersApi = {
  async getProfile() {
    const res = await api.get('/users/me');
    return normalizeProfile(unwrap<{ profile: Record<string, unknown> }>(res).profile);
  },

  async updateProfile(payload: Partial<Profile>) {
    const res = await api.patch('/users/me', payload);
    return normalizeProfile(unwrap<{ profile: Record<string, unknown> }>(res).profile);
  },

  async completeOnboarding(payload: {
    dob: string;
    sex: Profile['sex'];
    height_cm: number;
    weight_kg: number;
    resting_hr?: number;
    max_hr?: number;
    timezone?: string;
    profile_image?: string;
    profile_visibility?: Profile['profile_visibility'];
  }) {
    const res = await api.post('/users/onboarding', payload);
    return normalizeProfile(unwrap<{ profile: Record<string, unknown> }>(res).profile);
  },

  /**
   * Set, update, or REMOVE the profile photo.
   *   - pass a `data:image/...` URL or http(s) URL to set a new one
   *   - pass `null` to clear the current photo
   */
  async uploadProfileImage(profile_image: string | null) {
    const res = await api.post('/users/me/image', { profile_image });
    return normalizeProfile(unwrap<{ profile: Record<string, unknown> }>(res).profile);
  },

  // Sprint 2 backend additions — endpoints we'll create as part of Sprint 2.
  async getPreferences() {
    const res = await api.get('/users/me/preferences');
    return unwrap<{ preferences: UserPreferences }>(res).preferences;
  },

  async updatePreferences(payload: Partial<UserPreferences>) {
    const res = await api.patch('/users/me/preferences', payload);
    return unwrap<{ preferences: UserPreferences }>(res).preferences;
  },
};
