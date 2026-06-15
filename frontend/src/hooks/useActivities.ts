import { useQuery } from '@tanstack/react-query';
import { activitiesApi } from '@/lib/api/activities.api';
import { QUERY_KEYS } from '@/lib/queryClient';
import { useAuthStore } from '@/stores/authStore';
import type { ActivityListFilters } from '@/types/activity.types';

/**
 * Paged + filtered activity list, used by the Activities page.
 *
 * The previous-page-as-placeholder behaviour is what gives a smooth UX
 * when paginating — the table doesn't blank out between page flips.
 */
export function useActivities(filters: ActivityListFilters) {
    const accessToken = useAuthStore((s) => s.accessToken);
    return useQuery({
        queryKey: QUERY_KEYS.activityList(filters as Record<string, unknown>),
        queryFn: () => activitiesApi.list(filters),
        enabled: Boolean(accessToken),
        staleTime: 30_000,
        placeholderData: (prev) => prev,
    });
}
