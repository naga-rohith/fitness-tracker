import { api, unwrap } from './client';
import type {
    HealthDashboard,
    HealthTrends,
    HrZones,
    TrendPeriod,
} from '@/types/health.types';

export const healthApi = {
    async getDashboard(date?: string) {
        const res = await api.get('/health/dashboard', { params: date ? { date } : undefined });
        return unwrap<{ dashboard: HealthDashboard }>(res).dashboard;
    },

    async getTrends(period: TrendPeriod, date?: string) {
        const res = await api.get('/health/trends', {
            params: { period, ...(date ? { date } : {}) },
        });
        return unwrap<HealthTrends>(res);
    },

    async getHrZones() {
        const res = await api.get('/health/hr-zones');
        return unwrap<HrZones>(res);
    },
};
