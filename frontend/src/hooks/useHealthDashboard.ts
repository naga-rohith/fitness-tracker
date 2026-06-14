import { useQuery } from '@tanstack/react-query';
import { healthApi } from '@/lib/api/health.api';
import { QUERY_KEYS } from '@/lib/queryClient';
import { useAuthStore } from '@/stores/authStore';

export function useHealthDashboard(date?: string) {
    const accessToken = useAuthStore((s) => s.accessToken);
    return useQuery({
        queryKey: QUERY_KEYS.dashboard(date),
        queryFn: () => healthApi.getDashboard(date),
        enabled: Boolean(accessToken),
        staleTime: 30_000,
    });
}
