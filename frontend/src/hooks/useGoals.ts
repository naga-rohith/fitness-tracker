import { useQuery } from '@tanstack/react-query';
import { goalsApi } from '@/lib/api/goals.api';
import { QUERY_KEYS } from '@/lib/queryClient';
import { useAuthStore } from '@/stores/authStore';

export function useGoals() {
    const accessToken = useAuthStore((s) => s.accessToken);
    return useQuery({
        queryKey: QUERY_KEYS.goals,
        queryFn: goalsApi.list,
        enabled: Boolean(accessToken),
        staleTime: 60_000,
    });
}
