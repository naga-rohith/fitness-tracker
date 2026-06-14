import { useQuery } from '@tanstack/react-query';
import { healthApi } from '@/lib/api/health.api';
import { QUERY_KEYS } from '@/lib/queryClient';
import { useAuthStore } from '@/stores/authStore';
import type { TrendPeriod } from '@/types/health.types';

export function useHealthTrends(period: TrendPeriod = 'week') {
    const accessToken = useAuthStore((s) => s.accessToken);
    return useQuery({
        queryKey: QUERY_KEYS.trends(period),
        queryFn: () => healthApi.getTrends(period),
        enabled: Boolean(accessToken),
        staleTime: 60_000,
    });
}
