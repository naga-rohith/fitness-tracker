import { useQuery } from '@tanstack/react-query';
import { notificationsApi } from '@/lib/api/notifications.api';
import { QUERY_KEYS } from '@/lib/queryClient';
import { useAuthStore } from '@/stores/authStore';

export function useUnreadCount() {
  const accessToken = useAuthStore((s) => s.accessToken);
  return useQuery({
    queryKey: QUERY_KEYS.notificationsUnread,
    queryFn: notificationsApi.getUnreadCount,
    enabled: Boolean(accessToken),
    refetchInterval: 60_000, // refresh every 60 s
    staleTime: 30_000,
  });
}
