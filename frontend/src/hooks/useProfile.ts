import { useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { usersApi } from '@/lib/api/users.api';
import { QUERY_KEYS } from '@/lib/queryClient';
import { useAuthStore } from '@/stores/authStore';
import { isOnboardingComplete } from '@/types/user.types';

export function useProfile(options?: { enabled?: boolean }) {
  const accessToken = useAuthStore((s) => s.accessToken);
  const setProfile = useAuthStore((s) => s.setProfile);

  const query = useQuery({
    queryKey: QUERY_KEYS.me,
    queryFn: usersApi.getProfile,
    enabled: options?.enabled ?? Boolean(accessToken),
    staleTime: 60_000,
  });

  // Mirror server profile into the auth store so non-react-query code can read it
  useEffect(() => {
    if (query.data) setProfile(query.data);
  }, [query.data, setProfile]);

  return {
    ...query,
    profile: query.data,
    onboardingComplete: isOnboardingComplete(query.data),
  };
}
