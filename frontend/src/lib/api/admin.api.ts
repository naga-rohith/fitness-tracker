import { api, unwrap } from './client';
import type { AdminDashboardSummary } from '@/types/health.types';

export const adminApi = {
    async getDashboardSummary() {
        const res = await api.get('/admin/dashboard-summary');
        return unwrap<AdminDashboardSummary>(res);
    },
};
