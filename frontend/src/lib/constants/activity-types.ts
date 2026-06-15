import {
    Bike,
    Dumbbell,
    Flame,
    Footprints,
    Mountain,
    PersonStanding,
    Sparkles,
    Waves,
    Zap,
    type LucideIcon,
} from 'lucide-react';
import type { ActivityType } from '@/types/activity.types';

/**
 * UI metadata for every activity type. Kept in one place so the activity list,
 * filters, detail page, type pickers, and badges all stay visually consistent.
 *
 * `accent` references CSS variables defined in `index.css` so types
 * auto-adapt to light/dark + palette switches.
 */
export interface ActivityTypeMeta {
    type: ActivityType;
    label: string;
    Icon: LucideIcon;
    /** Tailwind background + text classes for the colored badge. */
    badgeClass: string;
    /** Hex color (resolved at runtime via brand vars) for charts/maps. */
    accent: string;
}

export const ACTIVITY_TYPE_META: Record<ActivityType, ActivityTypeMeta> = {
    RUN: {
        type: 'RUN',
        label: 'Run',
        Icon: Footprints,
        badgeClass: 'bg-orange-500/15 text-orange-600 dark:text-orange-400',
        accent: '#f97316',
    },
    WALK: {
        type: 'WALK',
        label: 'Walk',
        Icon: PersonStanding,
        badgeClass: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400',
        accent: '#10b981',
    },
    CYCLE: {
        type: 'CYCLE',
        label: 'Cycle',
        Icon: Bike,
        badgeClass: 'bg-sky-500/15 text-sky-600 dark:text-sky-400',
        accent: '#0ea5e9',
    },
    HIKE: {
        type: 'HIKE',
        label: 'Hike',
        Icon: Mountain,
        badgeClass: 'bg-lime-500/15 text-lime-600 dark:text-lime-400',
        accent: '#84cc16',
    },
    SWIM: {
        type: 'SWIM',
        label: 'Swim',
        Icon: Waves,
        badgeClass: 'bg-cyan-500/15 text-cyan-600 dark:text-cyan-400',
        accent: '#06b6d4',
    },
    STRENGTH: {
        type: 'STRENGTH',
        label: 'Strength',
        Icon: Dumbbell,
        badgeClass: 'bg-violet-500/15 text-violet-600 dark:text-violet-400',
        accent: '#8b5cf6',
    },
    YOGA: {
        type: 'YOGA',
        label: 'Yoga',
        Icon: Sparkles,
        badgeClass: 'bg-pink-500/15 text-pink-600 dark:text-pink-400',
        accent: '#ec4899',
    },
    HIIT: {
        type: 'HIIT',
        label: 'HIIT',
        Icon: Zap,
        badgeClass: 'bg-red-500/15 text-red-600 dark:text-red-400',
        accent: '#ef4444',
    },
    OTHER: {
        type: 'OTHER',
        label: 'Other',
        Icon: Flame,
        badgeClass: 'bg-slate-500/15 text-slate-600 dark:text-slate-400',
        accent: '#64748b',
    },
};

export const ALL_ACTIVITY_TYPES: ActivityType[] = Object.keys(
    ACTIVITY_TYPE_META,
) as ActivityType[];

/** Fall back gracefully if the backend ever returns an unknown type. */
export function getActivityMeta(type: string): ActivityTypeMeta {
    return ACTIVITY_TYPE_META[type as ActivityType] ?? ACTIVITY_TYPE_META.OTHER;
}
