import { api, unwrap } from './client';
import type { Activity } from '@/types/health.types';

export const activitiesApi = {
    async list(params?: { page?: number; limit?: number }) {
        const res = await api.get('/activities', { params });
        return unwrap<{ activities: Activity[]; total?: number }>(res);
    },
};
