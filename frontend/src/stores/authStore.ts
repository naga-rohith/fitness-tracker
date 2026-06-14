import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { AuthStatus, AuthUser } from '@/types/auth.types';
import type { Profile } from '@/types/user.types';

interface AuthState {
  user: AuthUser | null;
  profile: Profile | null;
  accessToken: string | null;
  refreshToken: string | null;
  status: AuthStatus;

  setSession: (session: {
    accessToken: string;
    refreshToken: string;
    user?: AuthUser;
  }) => void;
  setProfile: (profile: Profile | null) => void;
  setStatus: (status: AuthStatus) => void;
  clearSession: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      profile: null,
      accessToken: null,
      refreshToken: null,
      status: 'unauthenticated',

      setSession: ({ accessToken, refreshToken, user }) =>
        set((state) => ({
          accessToken,
          refreshToken,
          user: user ?? state.user,
          status: 'authenticated',
        })),
      setProfile: (profile) => set({ profile }),
      setStatus: (status) => set({ status }),
      clearSession: () =>
        set({
          user: null,
          profile: null,
          accessToken: null,
          refreshToken: null,
          status: 'unauthenticated',
        }),
    }),
    {
      name: 'pulse-auth',
      partialize: (state) => ({
        user: state.user,
        profile: state.profile,
        accessToken: state.accessToken,
        refreshToken: state.refreshToken,
      }),
      onRehydrateStorage: () => (state) => {
        if (state?.accessToken) state.status = 'authenticated';
      },
    },
  ),
);
