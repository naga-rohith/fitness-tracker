import {
    Bar,
    BarChart,
    CartesianGrid,
    Legend,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
} from 'recharts';
import { ChartEmpty, ChartTooltipContent, formatDayLabel } from './chart-utils';
import { Skeleton } from '@/components/ui/skeleton';
import { formatNumber } from '@/lib/utils';
import type { TrendDataPoint } from '@/types/health.types';

export function CaloriesBarChart({
    data,
    loading,
    height = 260,
}: {
    data: TrendDataPoint[] | undefined;
    loading?: boolean;
    height?: number;
}) {
    if (loading) return <Skeleton style={{ height }} className="w-full" />;
    if (!data || data.length === 0) {
        return <ChartEmpty title="No calorie data" hint="Workouts will populate this chart." />;
    }

    const chartData = data.map((d) => ({
        label: formatDayLabel(d.date),
        active: d.calories_active ?? d.calories_burned ?? 0,
        resting: d.calories_resting ?? 0,
    }));

    return (
        <ResponsiveContainer width="100%" height={height}>
            <BarChart data={chartData} margin={{ top: 8, right: 8, bottom: 0, left: -16 }} barCategoryGap="20%">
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
                    cursor={{ fill: 'hsl(var(--muted))', opacity: 0.4 }}
                    content={({ active, payload, label }) => {
                        if (!active || !payload?.length) return null;
                        return (
                            <ChartTooltipContent
                                label={label as string}
                                items={payload.map((p) => ({
                                    label: p.name === 'active' ? 'Active' : 'Resting',
                                    value: `${formatNumber(p.value as number)} kcal`,
                                    color: p.color as string,
                                }))}
                            />
                        );
                    }}
                />
                <Legend
                    formatter={(value) => (
                        <span className="text-xs text-muted-foreground">
                            {value === 'active' ? 'Active' : 'Resting'}
                        </span>
                    )}
                    iconType="circle"
                    iconSize={8}
                />
                <Bar
                    dataKey="resting"
                    stackId="cal"
                    fill="hsl(var(--muted-foreground) / 0.4)"
                    radius={[0, 0, 4, 4]}
                />
                <Bar
                    dataKey="active"
                    stackId="cal"
                    fill="hsl(var(--brand-coral))"
                    radius={[4, 4, 0, 0]}
                />
            </BarChart>
        </ResponsiveContainer>
    );
}
