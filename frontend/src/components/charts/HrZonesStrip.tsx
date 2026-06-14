import { ChartEmpty } from './chart-utils';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';
import type { HrZones } from '@/types/health.types';

const ZONE_COLORS = [
    'bg-blue-500',
    'bg-success',
    'bg-amber-500',
    'bg-brand-coral',
    'bg-destructive',
];

const ZONE_TEXT_COLORS = [
    'text-blue-500',
    'text-success',
    'text-amber-500',
    'text-brand-coral',
    'text-destructive',
];

export function HrZonesStrip({
    data,
    loading,
}: {
    data: HrZones | undefined;
    loading?: boolean;
}) {
    if (loading) return <Skeleton className="h-32 w-full" />;
    if (!data || !data.zones) {
        return (
            <ChartEmpty
                title="No heart-rate data"
                hint="Set your resting and max HR in Profile to see your zones."
            />
        );
    }

    const zones = [
        data.zones.zone1,
        data.zones.zone2,
        data.zones.zone3,
        data.zones.zone4,
        data.zones.zone5,
    ];

    // Compute the total span so each segment widths proportional to its range.
    const totalSpan = zones[4]!.max - zones[0]!.min;

    return (
        <div className="space-y-4">
            <div className="flex h-3 overflow-hidden rounded-full">
                {zones.map((z, i) => {
                    const widthPct = ((z.max - z.min) / totalSpan) * 100;
                    return (
                        <div
                            key={i}
                            className={cn('h-full', ZONE_COLORS[i])}
                            style={{ width: `${widthPct}%` }}
                            title={`${z.name}: ${z.min}-${z.max} bpm`}
                        />
                    );
                })}
            </div>

            <ul className="grid grid-cols-1 gap-2 sm:grid-cols-5">
                {zones.map((z, i) => (
                    <li
                        key={i}
                        className="rounded-lg border border-border/60 bg-muted/30 p-2 text-center"
                    >
                        <p className={cn('text-[10px] font-semibold uppercase tracking-wider', ZONE_TEXT_COLORS[i])}>
                            Z{i + 1}
                        </p>
                        <p className="mt-0.5 text-xs font-medium">{z.name}</p>
                        <p className="text-[11px] text-muted-foreground">
                            {z.min}–{z.max}
                        </p>
                    </li>
                ))}
            </ul>

            <div className="flex justify-between text-[11px] text-muted-foreground">
                <span>Resting: {data.resting_hr ?? '—'} bpm</span>
                <span>Max: {data.max_hr ?? '—'} bpm</span>
            </div>
        </div>
    );
}
