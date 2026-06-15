import { useQuery } from '@tanstack/react-query';
import { healthApi } from '@/lib/api/health.api';
import { QUERY_KEYS } from '@/lib/queryClient';
import { useAuthStore } from '@/stores/authStore';

/**
 * Fetches daily water totals over a date range, backing the
 * Today/Week/Month/Year toggles and the calendar heatmap.
 *
 * Both `from` and `to` are YYYY-MM-DD strings. Pass them undefined together
 * to get the backend default (last 30 days).
 */
export function useWaterHistory(range?: { from?: string; to?: string }) {
    const accessToken = useAuthStore((s) => s.accessToken);
    const normalized = {
        ...(range?.from ? { from: range.from } : {}),
        ...(range?.to ? { to: range.to } : {}),
    };
    return useQuery({
        queryKey: QUERY_KEYS.waterHistory(normalized),
        queryFn: () => healthApi.getWaterHistory(normalized),
        enabled: Boolean(accessToken),
        staleTime: 60_000,
    });
}
