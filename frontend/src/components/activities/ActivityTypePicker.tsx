import { cn } from '@/lib/utils';
import {
    ACTIVITY_TYPE_META,
    ALL_ACTIVITY_TYPES,
} from '@/lib/constants/activity-types';
import type { ActivityType } from '@/types/activity.types';

interface ActivityTypePickerProps {
    value: ActivityType;
    onChange: (type: ActivityType) => void;
    /** Restrict the visible options. Defaults to every type. */
    options?: ActivityType[];
    className?: string;
}

/**
 * Grid of selectable activity-type tiles. Used by the Recorder to pick the
 * workout type up-front. Designed to be tappable on mobile (44px+ targets).
 */
export function ActivityTypePicker({
    value,
    onChange,
    options = ALL_ACTIVITY_TYPES,
    className,
}: ActivityTypePickerProps) {
    return (
        <div
            className={cn(
                'grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-5',
                className,
            )}
        >
            {options.map((type) => {
                const meta = ACTIVITY_TYPE_META[type];
                const selected = value === type;
                return (
                    <button
                        key={type}
                        type="button"
                        onClick={() => onChange(type)}
                        aria-pressed={selected}
                        className={cn(
                            'group flex flex-col items-center gap-1.5 rounded-xl border-2 px-2 py-3 text-xs font-medium transition-all',
                            selected
                                ? 'border-primary bg-primary/10 text-primary'
                                : 'border-border bg-card text-foreground/80 hover:border-primary/40 hover:bg-muted',
                        )}
                    >
                        <span
                            className={cn(
                                'flex h-9 w-9 items-center justify-center rounded-full transition-colors',
                                selected ? 'bg-primary text-primary-foreground' : meta.badgeClass,
                            )}
                        >
                            <meta.Icon className="h-4 w-4" />
                        </span>
                        {meta.label}
                    </button>
                );
            })}
        </div>
    );
}
