import { useQuery } from '@tanstack/react-query';
import { healthApi } from '@/lib/api/health.api';
import { QUERY_KEYS } from '@/lib/queryClient';
import { useAuthStore } from '@/stores/authStore';

export function useWeightHistory(range: { from?: string; to?: string } = {}) {
    const accessToken = useAuthStore((s) => s.accessToken);
    return useQuery({
        queryKey: QUERY_KEYS.weightHistory(range),
        queryFn: () => healthApi.getWeightHistory(range),
        enabled: Boolean(accessToken),
        staleTime: 60_000,
    });
}
