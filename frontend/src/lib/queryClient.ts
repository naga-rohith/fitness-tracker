import { QueryClient } from '@tanstack/react-query';

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      gcTime: 5 * 60_000,
      refetchOnWindowFocus: false,
      retry: (failureCount, error) => {
        // Don't retry 4xx (client errors). Axios-like error shape.
        const status = (error as { response?: { status?: number } })?.response?.status;
        if (status && status >= 400 && status < 500) return false;
        return failureCount < 2;
      },
    },
    mutations: {
      retry: false,
    },
  },
});

export const QUERY_KEYS = {
  me: ['users', 'me'] as const,
  preferences: ['users', 'me', 'preferences'] as const,
  notifications: ['notifications'] as const,
  notificationsUnread: ['notifications', 'unread-count'] as const,
  dashboard: (date?: string) =>
    date ? (['health', 'dashboard', date] as const) : (['health', 'dashboard'] as const),
  trends: (period: string) => ['health', 'trends', period] as const,
  hrZones: ['health', 'hr-zones'] as const,
  activities: (page: number) => ['activities', { page }] as const,
  goals: ['goals'] as const,
  achievementsMe: ['achievements', 'me'] as const,
  achievementsCatalog: ['achievements', 'badges'] as const,
  trainerSummary: ['trainer', 'dashboard-summary'] as const,
  adminSummary: ['admin', 'dashboard-summary'] as const,

  // Sprint 3 — Activities + Health detail
  activityTypes: ['activities', 'types'] as const,
  activityList: (filters: Record<string, unknown>) =>
    ['activities', 'list', filters] as const,
  activityDetail: (id: string) => ['activities', 'detail', id] as const,
  weightHistory: (range: { from?: string; to?: string }) =>
    ['health', 'weight', range] as const,
  waterDay: (date: string) => ['health', 'water', date] as const,
  waterHistory: (range: { from?: string; to?: string }) =>
    ['health', 'water', 'history', range] as const,
  sleepHistory: (range: { from?: string; to?: string }) =>
    ['health', 'sleep', range] as const,
  hrHistory: (params: { from?: string; to?: string; granularity?: string }) =>
    ['health', 'heart-rate', params] as const,
};
