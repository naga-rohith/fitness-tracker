import { useQuery } from '@tanstack/react-query';
import { healthApi } from '@/lib/api/health.api';
import { QUERY_KEYS } from '@/lib/queryClient';
import { useAuthStore } from '@/stores/authStore';

export function useWaterDay(date?: string) {
    const accessToken = useAuthStore((s) => s.accessToken);
    const targetDate = date ?? new Date().toISOString().split('T')[0]!;
    return useQuery({
        queryKey: QUERY_KEYS.waterDay(targetDate),
        queryFn: () => healthApi.getWaterDay(targetDate),
        enabled: Boolean(accessToken),
        staleTime: 15_000,
    });
}
