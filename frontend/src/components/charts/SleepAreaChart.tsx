import {
    Area,
    AreaChart,
    CartesianGrid,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
} from 'recharts';
import { ChartEmpty, ChartTooltipContent, formatDayLabel } from './chart-utils';
import { Skeleton } from '@/components/ui/skeleton';
import { formatDuration } from '@/lib/utils';
import type { TrendDataPoint } from '@/types/health.types';

export function SleepAreaChart({
    data,
    loading,
    height = 220,
}: {
    data: TrendDataPoint[] | undefined;
    loading?: boolean;
    height?: number;
}) {
    if (loading) return <Skeleton style={{ height }} className="w-full" />;

    const hasData = data?.some((d) => typeof d.sleep_min === 'number' && d.sleep_min > 0);
    if (!data || !hasData) {
        return (
            <ChartEmpty
                title="No sleep data"
                hint="Connect a wearable in Settings to track sleep."
            />
        );
    }

    const chartData = data.map((d) => ({
        label: formatDayLabel(d.date),
        hours: ((d.sleep_min ?? 0) / 60).toFixed(2),
        sleep_min: d.sleep_min ?? 0,
    }));

    return (
        <ResponsiveContainer width="100%" height={height}>
            <AreaChart data={chartData} margin={{ top: 8, right: 8, bottom: 0, left: -16 }}>
                <defs>
                    <linearGradient id="sleep-fill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="hsl(var(--brand-lavender))" stopOpacity={0.4} />
                        <stop offset="100%" stopColor="hsl(var(--brand-lavender))" stopOpacity={0} />
                    </linearGradient>
                </defs>
                <CartesianGrid stroke="hsl(var(--border))" strokeDasharray="3 3" vertical={false} />
                <XAxis
                    dataKey="label"
                    stroke="hsl(var(--muted-foreground))"
                    fontSize={11}
                    tickLine={false}
                    axisLine={false}
                />
                <YAxis
                    stroke="hsl(var(--muted-foreground))"
                    fontSize={11}
                    tickLine={false}
                    axisLine={false}
                    tickFormatter={(v) => `${v}h`}
                    domain={[0, 'dataMax + 1']}
                />
                <Tooltip
                    cursor={{ stroke: 'hsl(var(--brand-lavender))', strokeWidth: 1, strokeDasharray: '3 3' }}
                    content={({ active, payload, label }) => {
                        if (!active || !payload?.length) return null;
                        const item = payload[0]?.payload as { sleep_min: number } | undefined;
                        return (
                            <ChartTooltipContent
                                label={label as string}
                                items={[
                                    {
                                        label: 'Sleep',
                                        value: formatDuration((item?.sleep_min ?? 0) * 60),
                                        color: 'hsl(var(--brand-lavender))',
                                    },
                                ]}
                            />
                        );
                    }}
                />
                <Area
                    type="monotone"
                    dataKey="hours"
                    stroke="hsl(var(--brand-lavender))"
                    strokeWidth={2.5}
                    fill="url(#sleep-fill)"
                />
            </AreaChart>
        </ResponsiveContainer>
    );
}
