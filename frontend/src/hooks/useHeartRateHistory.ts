import { useQuery } from '@tanstack/react-query';
import { healthApi } from '@/lib/api/health.api';
import { QUERY_KEYS } from '@/lib/queryClient';
import { useAuthStore } from '@/stores/authStore';
import type { HrGranularity } from '@/types/health.types';

export function useHeartRateHistory(params: {
    from?: string;
    to?: string;
    granularity?: HrGranularity;
} = {}) {
    const accessToken = useAuthStore((s) => s.accessToken);
    return useQuery({
        queryKey: QUERY_KEYS.hrHistory(params),
        queryFn: () => healthApi.getHeartRateHistory(params),
        enabled: Boolean(accessToken),
        staleTime: 60_000,
    });
}
