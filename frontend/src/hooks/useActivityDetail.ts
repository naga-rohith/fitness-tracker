import { useQuery } from '@tanstack/react-query';
import { activitiesApi } from '@/lib/api/activities.api';
import { QUERY_KEYS } from '@/lib/queryClient';
import { useAuthStore } from '@/stores/authStore';

export function useActivityDetail(id: string | undefined) {
    const accessToken = useAuthStore((s) => s.accessToken);
    return useQuery({
        queryKey: QUERY_KEYS.activityDetail(id ?? ''),
        queryFn: () => activitiesApi.getById(id!),
        enabled: Boolean(accessToken) && Boolean(id),
        staleTime: 60_000,
    });
}
