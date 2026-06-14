import { useEffect } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { preferencesApi } from '@/lib/api/preferences.api';
import { QUERY_KEYS } from '@/lib/queryClient';
import { useAuthStore } from '@/stores/authStore';
import { useThemeStore } from '@/stores/themeStore';
import type { UserPreferences } from '@/types/user.types';

/**
 * Bridges the server-side `user_preferences` row with the client-side `themeStore`.
 *
 * - On first load it pulls the server row and pushes `theme + palette` into the
 *   local store so the UI matches the user's stored choice from any device.
 * - When the user toggles theme/palette in the UI, call `mutation.mutate(...)`
 *   to round-trip the change to the backend; the local store updates instantly
 *   for snappy UX and the network call runs in the background.
 */
export function usePreferences(options?: { enabled?: boolean }) {
    const accessToken = useAuthStore((s) => s.accessToken);
    const queryClient = useQueryClient();

    const setMode = useThemeStore((s) => s.setMode);
    const setPalette = useThemeStore((s) => s.setPalette);

    const query = useQuery({
        queryKey: QUERY_KEYS.preferences,
        queryFn: preferencesApi.getPreferences,
        enabled: options?.enabled ?? Boolean(accessToken),
        staleTime: 60_000,
    });

    // Mirror the server preferences into the local themeStore once loaded.
    useEffect(() => {
        if (!query.data) return;
        setMode(query.data.theme);
        setPalette(query.data.palette);
    }, [query.data, setMode, setPalette]);

    const mutation = useMutation({
        mutationFn: preferencesApi.updatePreferences,
        onMutate: async (patch) => {
            // Optimistic update so the UI feels instant.
            await queryClient.cancelQueries({ queryKey: QUERY_KEYS.preferences });
            const previous = queryClient.getQueryData<UserPreferences>(
                QUERY_KEYS.preferences,
            );
            if (previous) {
                queryClient.setQueryData<UserPreferences>(QUERY_KEYS.preferences, {
                    ...previous,
                    ...patch,
                });
            }
            return { previous };
        },
        onError: (_err, _patch, ctx) => {
            // Roll back on failure.
            if (ctx?.previous) {
                queryClient.setQueryData(QUERY_KEYS.preferences, ctx.previous);
            }
            toast.error("Couldn't save your preferences. Please try again.");
        },
        onSuccess: (data) => {
            queryClient.setQueryData(QUERY_KEYS.preferences, data);
        },
    });

    return {
        ...query,
        preferences: query.data,
        update: mutation.mutate,
        updateAsync: mutation.mutateAsync,
        isUpdating: mutation.isPending,
    };
}
