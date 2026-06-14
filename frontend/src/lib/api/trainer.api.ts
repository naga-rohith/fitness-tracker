import { api, unwrap } from './client';
import type { TrainerDashboardSummary } from '@/types/health.types';

export const trainerApi = {
    async getDashboardSummary() {
        const res = await api.get('/trainer/dashboard-summary');
        return unwrap<TrainerDashboardSummary>(res);
    },
};
