import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import {
    healthApi,
    type LogSleepInput,
    type LogWaterInput,
    type LogWeightInput,
} from '@/lib/api/health.api';
import { QUERY_KEYS } from '@/lib/queryClient';

/**
 * Logging mutations for Weight / Water / Sleep. Each one:
 *   - hits the existing POST /api/health/* endpoint
 *   - invalidates the relevant range query so charts refresh
 *   - also invalidates the dashboard so the KPI tiles update
 *   - shows a Sonner toast on success / failure
 */

export function useLogWeight() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (input: LogWeightInput) => healthApi.logWeight(input),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['health', 'weight'] });
            queryClient.invalidateQueries({ queryKey: ['health', 'dashboard'] });
            toast.success('Weight logged');
        },
        onError: () => toast.error('Could not log weight'),
    });
}

export function useLogWater() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (input: LogWaterInput) => healthApi.logWater(input),
        onSuccess: (_data, input) => {
            queryClient.invalidateQueries({ queryKey: QUERY_KEYS.waterDay(input.date) });
            // Any cached `getWaterHistory` ranges that include this date need to refresh
            queryClient.invalidateQueries({ queryKey: ['health', 'water', 'history'] });
            queryClient.invalidateQueries({ queryKey: ['health', 'dashboard'] });
            toast.success('Water logged');
        },
        onError: () => toast.error('Could not log water'),
    });
}

export function useLogSleep() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (input: LogSleepInput) => healthApi.logSleep(input),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['health', 'sleep'] });
            queryClient.invalidateQueries({ queryKey: ['health', 'dashboard'] });
            toast.success('Sleep logged');
        },
        onError: () => toast.error('Could not log sleep'),
    });
}
