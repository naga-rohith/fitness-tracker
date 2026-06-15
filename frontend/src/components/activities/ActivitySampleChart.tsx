import {
    Area,
    AreaChart,
    CartesianGrid,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
} from 'recharts';
import { ChartTooltipContent } from '@/components/charts/chart-utils';
import { formatDuration } from '@/lib/utils';
import type { ActivitySample } from '@/types/activity.types';

interface ActivitySampleChartProps {
    samples: ActivitySample[];
    metric: 'hr' | 'pace';
    color: string;
    height?: number;
}

/**
 * Line/area chart for a single per-sample metric inside an activity.
 *
 * - `hr` plots beats-per-minute.
 * - `pace` plots seconds-per-km converted to a min'sec" label.
 *
 * X axis is "minutes since start" computed off the first sample's timestamp.
 */
export function ActivitySampleChart({
    samples,
    metric,
    color,
    height = 180,
}: ActivitySampleChartProps) {
    if (samples.length === 0) {
        return (
            <div className="grid h-full place-items-center py-8 text-xs text-muted-foreground">
                No samples
            </div>
        );
    }

    const firstTs = new Date(samples[0]!.ts).getTime();
    const data = samples
        .filter((s) => (metric === 'hr' ? s.hr > 0 : s.pace_s_per_km > 0))
        .map((s) => ({
            minute: Math.round((new Date(s.ts).getTime() - firstTs) / 60000),
            value: metric === 'hr' ? s.hr : s.pace_s_per_km,
        }));

    if (data.length === 0) {
        return (
            <div className="grid h-full place-items-center py-8 text-xs text-muted-foreground">
                No {metric === 'hr' ? 'heart rate' : 'pace'} data
            </div>
        );
    }

    const formatY =
        metric === 'hr'
            ? (v: number) => `${v}`
            : (v: number) => {
                  const m = Math.floor(v / 60);
                  const s = Math.round(v % 60);
                  return `${m}:${String(s).padStart(2, '0')}`;
              };

    const label = metric === 'hr' ? 'Heart rate (bpm)' : 'Pace (min/km)';

    return (
        <ResponsiveContainer width="100%" height={height}>
            <AreaChart data={data} margin={{ top: 5, right: 12, left: 0, bottom: 0 }}>
                <defs>
                    <linearGradient id={`fill-${metric}`} x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor={color} stopOpacity={0.35} />
                        <stop offset="100%" stopColor={color} stopOpacity={0} />
                    </linearGradient>
                </defs>
                <CartesianGrid stroke="hsl(var(--border))" strokeDasharray="3 3" />
                <XAxis
                    dataKey="minute"
                    stroke="hsl(var(--muted-foreground))"
                    tickFormatter={(v) => formatDuration(Number(v) * 60).replace(' 0s', '')}
                    fontSize={11}
                />
                <YAxis
                    stroke="hsl(var(--muted-foreground))"
                    tickFormatter={formatY}
                    fontSize={11}
                    width={48}
                />
                <Tooltip
                    cursor={{ stroke: 'hsl(var(--border))' }}
                    content={({ payload, label: l }) => {
                        if (!payload?.length) return null;
                        const point = payload[0]!;
                        return (
                            <ChartTooltipContent
                                label={`${l} min`}
                                items={[
                                    {
                                        label,
                                        value: formatY(Number(point.value ?? 0)),
                                        color,
                                    },
                                ]}
                            />
                        );
                    }}
                />
                <Area
                    type="monotone"
                    dataKey="value"
                    stroke={color}
                    strokeWidth={2}
                    fill={`url(#fill-${metric})`}
                />
            </AreaChart>
        </ResponsiveContainer>
    );
}
