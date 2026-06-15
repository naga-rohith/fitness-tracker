import { api, unwrap } from './client';
import type {
    HealthDashboard,
    HealthTrends,
    HeartRateHistoryResponse,
    HrGranularity,
    HrZones,
    SleepHistoryResponse,
    TrendPeriod,
    WaterDayResponse,
    WaterHistoryResponse,
    WeightHistoryResponse,
} from '@/types/health.types';

export interface LogWeightInput {
    weight_kg: number;
    body_fat_pct?: number;
    source?: 'MANUAL' | 'DEVICE';
}

export interface LogWaterInput {
    date: string;
    ml: number;
}

export interface LogSleepInput {
    start_at: string;
    end_at: string;
    score?: number;
}

export const healthApi = {
    /* ---------- Existing Sprint 2 endpoints ---------------------------- */

    async getDashboard(date?: string) {
        const res = await api.get('/health/dashboard', {
            params: date ? { date } : undefined,
        });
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

    /* ---------- Sprint 3 — Range readers ------------------------------- */

    async getWeightHistory(range?: { from?: string; to?: string }) {
        const res = await api.get('/health/weight', { params: range });
        return unwrap<WeightHistoryResponse>(res);
    },

    async getWaterDay(date?: string) {
        const res = await api.get('/health/water', {
            params: date ? { date } : undefined,
        });
        return unwrap<WaterDayResponse>(res);
    },

    async getWaterHistory(range?: { from?: string; to?: string }) {
        const res = await api.get('/health/water/history', { params: range });
        return unwrap<WaterHistoryResponse>(res);
    },

    async getSleepHistory(range?: { from?: string; to?: string }) {
        const res = await api.get('/health/sleep', { params: range });
        return unwrap<SleepHistoryResponse>(res);
    },

    async getHeartRateHistory(params?: {
        from?: string;
        to?: string;
        granularity?: HrGranularity;
    }) {
        const res = await api.get('/health/heart-rate', { params });
        return unwrap<HeartRateHistoryResponse>(res);
    },

    /* ---------- Sprint 2 — Log mutations (POST) ------------------------ */

    async logWeight(input: LogWeightInput) {
        const res = await api.post('/health/weight', input);
        return unwrap<{ log: { weight_kg: number; ts: string } }>(res).log;
    },

    async logWater(input: LogWaterInput) {
        const res = await api.post('/health/water', input);
        return unwrap<{ log: { ml: number; date: string } }>(res).log;
    },

    async logSleep(input: LogSleepInput) {
        const res = await api.post('/health/sleep', input);
        return unwrap<{ log: { duration_min: number; score: number } }>(res).log;
    },
};
