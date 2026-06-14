import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatNumber(value: number, options?: Intl.NumberFormatOptions) {
  return new Intl.NumberFormat('en-US', options).format(value);
}

export function formatDistance(meters: number) {
  if (meters < 1000) return `${Math.round(meters)} m`;
  return `${(meters / 1000).toFixed(2)} km`;
}

/**
 * Format a `YYYY-MM-DD` calendar date (NOT a timestamp) as a human-readable
 * date. Uses UTC so that "2004-09-18" never silently shifts to "2004-09-17" in
 * timezones west of GMT.
 */
export function formatDate(
  value: string | null | undefined,
  options: Intl.DateTimeFormatOptions = { year: 'numeric', month: 'short', day: 'numeric' },
): string {
  if (!value) return '—';
  // If the value is just YYYY-MM-DD, parse it as UTC so the displayed day matches
  // the stored day in every timezone. Pass non-date strings through as-is.
  const isPlainDate = /^\d{4}-\d{2}-\d{2}$/.test(value);
  const date = isPlainDate ? new Date(`${value}T00:00:00Z`) : new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat(undefined, {
    ...options,
    timeZone: isPlainDate ? 'UTC' : undefined,
  }).format(date);
}

export function formatDuration(seconds: number) {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = Math.floor(seconds % 60);
  if (h) return `${h}h ${m}m`;
  if (m) return `${m}m ${s}s`;
  return `${s}s`;
}

export function getInitials(name: string | null | undefined) {
  if (!name || typeof name !== 'string') return '?';
  const initials = name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
  return initials || '?';
}

export function delay(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
