import { cn } from '@/lib/utils';
import { getActivityMeta } from '@/lib/constants/activity-types';

interface ActivityTypeBadgeProps {
    type: string;
    size?: 'sm' | 'md';
    showLabel?: boolean;
    className?: string;
}

/**
 * Pill-shaped icon + (optional) label used by activity rows, the detail
 * header, and the recorder. Colors come from `ACTIVITY_TYPE_META` so the
 * visual language is identical everywhere.
 */
export function ActivityTypeBadge({
    type,
    size = 'md',
    showLabel = true,
    className,
}: ActivityTypeBadgeProps) {
    const meta = getActivityMeta(type);
    const sizes = size === 'sm' ? 'h-7 px-2 text-xs' : 'h-9 px-3 text-sm';
    const iconSize = size === 'sm' ? 'h-3.5 w-3.5' : 'h-4 w-4';

    return (
        <span
            className={cn(
                'inline-flex items-center gap-1.5 rounded-full font-semibold',
                meta.badgeClass,
                sizes,
                className,
            )}
        >
            <meta.Icon className={iconSize} />
            {showLabel && meta.label}
        </span>
    );
}
