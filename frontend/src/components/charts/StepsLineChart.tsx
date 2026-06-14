import {
    Area,
    AreaChart,
    CartesianGrid,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
} from 'recharts';
import { Footprints } from 'lucide-react';
import { ChartEmpty, ChartTooltipContent, formatDayLabel } from './chart-utils';
import { Skeleton } from '@/components/ui/skeleton';
import { formatNumber } from '@/lib/utils';
import type { TrendDataPoint } from '@/types/health.types';

export function StepsLineChart({
    data,
    loading,
    height = 260,
}: {
    data: TrendDataPoint[] | undefined;
    loading?: boolean;
    height?: number;
}) {
    if (loading) {
        return <Skeleton style={{ height }} className="w-full" />;
    }
    if (!data || data.length === 0) {
        return (
            <ChartEmpty
                title="No step data this week"
                hint="Take a walk and we'll plot it here."
            />
        );
    }

    const chartData = data.map((d) => ({
        date: d.date,
        label: formatDayLabel(d.date),
        steps: d.steps ?? 0,
    }));

    return (
        <ResponsiveContainer width="100%" height={height}>
            <AreaChart data={chartData} margin={{ top: 8, right: 8, bottom: 0, left: -16 }}>
                <defs>
                    <linearGradient id="steps-fill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="hsl(var(--primary))" stopOpacity={0.45} />
                        <stop offset="100%" stopColor="hsl(var(--primary))" stopOpacity={0} />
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
                    tickFormatter={(v) => formatNumber(v)}
                />
                <Tooltip
                    cursor={{ stroke: 'hsl(var(--primary))', strokeWidth: 1, strokeDasharray: '3 3' }}
                    content={({ active, payload, label }) => {
                        if (!active || !payload?.length) return null;
                        return (
                            <ChartTooltipContent
                                label={label as string}
                                items={[
                                    {
                                        label: 'Steps',
                                        value: formatNumber(payload[0]?.value as number),
                                        color: 'hsl(var(--primary))',
                                    },
                                ]}
                            />
                        );
                    }}
                />
                <Area
                    type="monotone"
                    dataKey="steps"
                    stroke="hsl(var(--primary))"
                    strokeWidth={2.5}
                    fill="url(#steps-fill)"
                    activeDot={{ r: 5, strokeWidth: 0, fill: 'hsl(var(--primary))' }}
                />
            </AreaChart>
        </ResponsiveContainer>
    );
}

StepsLineChart.Icon = Footprints;
