import { useQuery } from '@tanstack/react-query';
import { activitiesApi } from '@/lib/api/activities.api';
import { QUERY_KEYS } from '@/lib/queryClient';
import { useAuthStore } from '@/stores/authStore';
import { ALL_ACTIVITY_TYPES } from '@/lib/constants/activity-types';

/**
 * Activity types never change within a deploy, so we cache for the full
 * session and fall back to the local constant list if the request fails.
 */
export function useActivityTypes() {
    const accessToken = useAuthStore((s) => s.accessToken);
    return useQuery({
        queryKey: QUERY_KEYS.activityTypes,
        queryFn: activitiesApi.getTypes,
        enabled: Boolean(accessToken),
        staleTime: 24 * 60 * 60 * 1000,
        placeholderData: ALL_ACTIVITY_TYPES,
    });
}
