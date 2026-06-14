import { api, unwrap } from './client';
import type { UserPreferences } from '@/types/user.types';

export const preferencesApi = {
    async getPreferences(): Promise<UserPreferences> {
        const res = await api.get('/users/me/preferences');
        return unwrap<{ preferences: UserPreferences }>(res).preferences;
    },

    async updatePreferences(
        payload: Partial<UserPreferences>,
    ): Promise<UserPreferences> {
        const res = await api.patch('/users/me/preferences', payload);
        return unwrap<{ preferences: UserPreferences }>(res).preferences;
    },
};
