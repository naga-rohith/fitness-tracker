import { useEffect } from 'react';
import { useThemeStore } from '@/stores/themeStore';

function getSystemMode(): 'light' | 'dark' {
  if (typeof window === 'undefined') return 'light';
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const mode = useThemeStore((s) => s.mode);
  const palette = useThemeStore((s) => s.palette);
  const setResolvedMode = useThemeStore((s) => s.setResolvedMode);

  // Resolve light/dark and write data-mode + data-palette to <html>
  useEffect(() => {
    const resolved = mode === 'system' ? getSystemMode() : mode;
    setResolvedMode(resolved);
    document.documentElement.setAttribute('data-mode', resolved);
    document.documentElement.setAttribute('data-palette', palette);
  }, [mode, palette, setResolvedMode]);

  // Listen to OS theme changes when in 'system' mode
  useEffect(() => {
    if (mode !== 'system') return;
    const mql = window.matchMedia('(prefers-color-scheme: dark)');
    const handler = () => {
      const resolved = mql.matches ? 'dark' : 'light';
      setResolvedMode(resolved);
      document.documentElement.setAttribute('data-mode', resolved);
    };
    mql.addEventListener('change', handler);
    return () => mql.removeEventListener('change', handler);
  }, [mode, setResolvedMode]);

  return <>{children}</>;
}
