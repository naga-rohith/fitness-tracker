import { useQuery } from '@tanstack/react-query';
import { trainerApi } from '@/lib/api/trainer.api';
import { QUERY_KEYS } from '@/lib/queryClient';
import { useAuthStore } from '@/stores/authStore';
import { canSeeTrainer } from '@/lib/permissions';

export function useTrainerSummary() {
    const user = useAuthStore((s) => s.user);
    return useQuery({
        queryKey: QUERY_KEYS.trainerSummary,
        queryFn: trainerApi.getDashboardSummary,
        enabled: canSeeTrainer(user?.role),
        staleTime: 60_000,
    });
}
