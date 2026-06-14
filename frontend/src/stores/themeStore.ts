import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export type ThemeMode = 'light' | 'dark' | 'system';
export type Palette = 'default' | 'forest' | 'ocean' | 'sunset';

interface ThemeState {
  mode: ThemeMode;
  palette: Palette;
  resolvedMode: 'light' | 'dark'; // computed: if mode==='system', resolved from matchMedia
  setMode: (mode: ThemeMode) => void;
  setPalette: (palette: Palette) => void;
  setResolvedMode: (mode: 'light' | 'dark') => void;
}

export const useThemeStore = create<ThemeState>()(
  persist(
    (set) => ({
      mode: 'system',
      palette: 'default',
      resolvedMode: 'light',
      setMode: (mode) => set({ mode }),
      setPalette: (palette) => set({ palette }),
      setResolvedMode: (resolvedMode) => set({ resolvedMode }),
    }),
    {
      name: 'pulse-theme',
      partialize: (state) => ({ mode: state.mode, palette: state.palette }),
    },
  ),
);
