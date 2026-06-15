import { useRef } from 'react';
import { Filter, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import {
    ACTIVITY_TYPE_META,
    ALL_ACTIVITY_TYPES,
} from '@/lib/constants/activity-types';
import type { ActivityListFilters, ActivityType } from '@/types/activity.types';
import { cn } from '@/lib/utils';

interface ActivityFiltersProps {
    value: ActivityListFilters;
    onChange: (next: ActivityListFilters) => void;
    className?: string;
}

/**
 * Filter bar at the top of the Activities list. Type + date range only —
 * pagination is owned by the parent.
 *
 * Date inputs are native `<input type="date">` for zero extra deps and full
 * keyboard accessibility. The filter state is owned by the parent so URL
 * sync / bookmarking is trivial to add later.
 */
export function ActivityFilters({ value, onChange, className }: ActivityFiltersProps) {
    const setType = (type: ActivityType | undefined) => {
        const next = { ...value, page: 1 };
        if (type) {
            next.type = type;
        } else {
            delete next.type;
        }
        onChange(next);
    };

    const setFrom = (from: string) => onChange({ ...value, from: from || undefined, page: 1 });
    const setTo = (to: string) => onChange({ ...value, to: to || undefined, page: 1 });

    const reset = () => onChange({ page: 1, limit: value.limit ?? 20 });

    const isFiltered = Boolean(value.type || value.from || value.to);

    return (
        <div className={cn('space-y-3', className)}>
            <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-sm font-medium">
                    <Filter className="h-4 w-4 text-muted-foreground" />
                    Filters
                </div>
                {isFiltered && (
                    <Button
                        variant="ghost"
                        size="sm"
                        onClick={reset}
                        className="h-7 text-xs"
                    >
                        <X className="h-3 w-3" />
                        Clear
                    </Button>
                )}
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
                <button
                    type="button"
                    onClick={() => setType(undefined)}
                    className={cn(
                        'inline-flex h-7 items-center rounded-full border px-3 text-xs font-medium transition-colors',
                        !value.type
                            ? 'border-primary bg-primary/10 text-primary'
                            : 'border-border bg-card text-muted-foreground hover:text-foreground',
                    )}
                >
                    All
                </button>
                {ALL_ACTIVITY_TYPES.map((type) => {
                    const meta = ACTIVITY_TYPE_META[type];
                    const active = value.type === type;
                    return (
                        <button
                            key={type}
                            type="button"
                            onClick={() => setType(type)}
                            className={cn(
                                'inline-flex h-7 items-center gap-1 rounded-full border px-3 text-xs font-medium transition-colors',
                                active
                                    ? 'border-primary bg-primary/10 text-primary'
                                    : 'border-border bg-card text-muted-foreground hover:text-foreground',
                            )}
                        >
                            <meta.Icon className="h-3 w-3" />
                            {meta.label}
                        </button>
                    );
                })}
            </div>

            <div className="grid grid-cols-2 gap-3">
                <DateField
                    id="from"
                    label="From"
                    value={value.from?.split('T')[0] ?? ''}
                    onChange={(d) => setFrom(d ? `${d}T00:00:00Z` : '')}
                />
                <DateField
                    id="to"
                    label="To"
                    value={value.to?.split('T')[0] ?? ''}
                    onChange={(d) => setTo(d ? `${d}T23:59:59Z` : '')}
                />
            </div>
        </div>
    );
}

/**
 * Date field — native `<input type="date">` plus an onClick that explicitly
 * opens the picker.
 *
 * Why the onClick? Chrome only auto-opens the calendar when you hit the
 * tiny calendar icon at the right edge of the input; clicking the rest of
 * the input just focuses it (which most users read as "broken"). Calling
 * `showPicker()` from the input's own click handler is a user-gesture and
 * Chrome happily honors it.
 *
 * `Clear` button + value-as-clear shows up only once a date has been picked.
 */
function DateField({
    id,
    label,
    value,
    onChange,
}: {
    id: string;
    label: string;
    value: string;
    onChange: (value: string) => void;
}) {
    const ref = useRef<HTMLInputElement>(null);

    const openPicker = () => {
        const el = ref.current;
        if (!el) return;
        try {
            el.showPicker?.();
        } catch {
            // showPicker is blocked or unsupported — focusing still lets the
            // user type / use the native indicator on the right.
            el.focus();
        }
    };

    return (
        <div className="space-y-1">
            <div className="flex items-center justify-between">
                <Label htmlFor={id} className="text-xs text-muted-foreground">
                    {label}
                </Label>
                {value && (
                    <button
                        type="button"
                        onClick={() => onChange('')}
                        className="text-[10px] text-muted-foreground hover:text-foreground"
                    >
                        Clear
                    </button>
                )}
            </div>
            <input
                ref={ref}
                id={id}
                type="date"
                value={value}
                onChange={(e) => onChange(e.target.value)}
                onClick={openPicker}
                onFocus={openPicker}
                className={cn(
                    'flex h-9 w-full cursor-pointer rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground shadow-sm transition-colors',
                    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background',
                    '[&::-webkit-calendar-picker-indicator]:cursor-pointer',
                    '[&::-webkit-calendar-picker-indicator]:opacity-70',
                    '[&::-webkit-calendar-picker-indicator]:hover:opacity-100',
                    '[&::-webkit-calendar-picker-indicator]:dark:invert',
                )}
            />
        </div>
    );
}
