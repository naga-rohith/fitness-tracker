import { useQuery } from '@tanstack/react-query';
import { adminApi } from '@/lib/api/admin.api';
import { QUERY_KEYS } from '@/lib/queryClient';
import { useAuthStore } from '@/stores/authStore';
import { canSeeAdmin } from '@/lib/permissions';

export function useAdminSummary() {
    const user = useAuthStore((s) => s.user);
    return useQuery({
        queryKey: QUERY_KEYS.adminSummary,
        queryFn: adminApi.getDashboardSummary,
        enabled: canSeeAdmin(user?.role),
        staleTime: 60_000,
    });
}
