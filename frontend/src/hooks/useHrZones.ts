import { useQuery } from '@tanstack/react-query';
import { healthApi } from '@/lib/api/health.api';
import { QUERY_KEYS } from '@/lib/queryClient';
import { useAuthStore } from '@/stores/authStore';

export function useHrZones() {
    const accessToken = useAuthStore((s) => s.accessToken);
    return useQuery({
        queryKey: QUERY_KEYS.hrZones,
        queryFn: healthApi.getHrZones,
        enabled: Boolean(accessToken),
        staleTime: 5 * 60_000,
    });
}
