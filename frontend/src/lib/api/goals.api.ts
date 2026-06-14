import { api, unwrap } from './client';
import type { GoalProgress } from '@/types/health.types';

export const goalsApi = {
    async list() {
        const res = await api.get('/goals');
        return unwrap<{ goals: GoalProgress[] }>(res).goals;
    },
};
