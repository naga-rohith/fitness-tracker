import { useQuery } from '@tanstack/react-query';
import { activitiesApi } from '@/lib/api/activities.api';
import { QUERY_KEYS } from '@/lib/queryClient';
import { useAuthStore } from '@/stores/authStore';

export function useRecentActivities(page = 1, limit = 5) {
    const accessToken = useAuthStore((s) => s.accessToken);
    return useQuery({
        queryKey: QUERY_KEYS.activities(page),
        queryFn: () => activitiesApi.list({ page, limit }),
        enabled: Boolean(accessToken),
        staleTime: 30_000,
    });
}
