import { useMemo } from 'react';
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import { ChartEmpty, ChartTooltipContent } from './chart-utils';
import { Skeleton } from '@/components/ui/skeleton';
import type { Activity } from '@/types/health.types';

const COLORS = [
    'hsl(var(--primary))',
    'hsl(var(--brand-coral))',
    'hsl(var(--brand-lavender))',
    'hsl(var(--success))',
    'hsl(var(--brand-yellow))',
    'hsl(var(--brand-mint))',
];

function titleCase(s: string) {
    return s.replace(/_/g, ' ').toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase());
}

export function ActivityTypeDonut({
    activities,
    loading,
    height = 260,
}: {
    activities: Activity[] | undefined;
    loading?: boolean;
    height?: number;
}) {
    const data = useMemo(() => {
        if (!activities || activities.length === 0) return [];
        const counts = new Map<string, number>();
        for (const a of activities) {
            counts.set(a.type, (counts.get(a.type) ?? 0) + 1);
        }
        return [...counts.entries()]
            .sort((a, b) => b[1] - a[1])
            .slice(0, 6)
            .map(([type, value]) => ({ type, value, label: titleCase(type) }));
    }, [activities]);

    if (loading) return <Skeleton style={{ height }} className="w-full" />;
    if (data.length === 0) {
        return <ChartEmpty title="No activities yet" hint="Your workout mix shows here." />;
    }

    const total = data.reduce((sum, d) => sum + d.value, 0);

    return (
        <div className="grid grid-cols-1 items-center gap-4 sm:grid-cols-[1fr_minmax(0,180px)]">
            <ResponsiveContainer width="100%" height={height}>
                <PieChart>
                    <Tooltip
                        content={({ active, payload }) => {
                            if (!active || !payload?.length) return null;
                            const p = payload[0];
                            const datum = p?.payload as { label: string; value: number } | undefined;
                            return (
                                <ChartTooltipContent
                                    items={[
                                        {
                                            label: datum?.label ?? '',
                                            value: `${datum?.value ?? 0} (${(((datum?.value ?? 0) / total) * 100).toFixed(0)}%)`,
                                            color: (p?.payload?.fill as string) ?? COLORS[0]!,
                                        },
                                    ]}
                                />
                            );
                        }}
                    />
                    <Pie
                        data={data}
                        dataKey="value"
                        nameKey="label"
                        innerRadius="60%"
                        outerRadius="90%"
                        paddingAngle={2}
                        stroke="hsl(var(--background))"
                        strokeWidth={2}
                    >
                        {data.map((_, i) => (
                            <Cell key={i} fill={COLORS[i % COLORS.length]} />
                        ))}
                    </Pie>
                </PieChart>
            </ResponsiveContainer>
            <ul className="space-y-2">
                {data.map((d, i) => (
                    <li key={d.type} className="flex items-center justify-between gap-2 text-xs">
                        <span className="flex items-center gap-2">
                            <span
                                className="h-2.5 w-2.5 rounded-full"
                                style={{ backgroundColor: COLORS[i % COLORS.length] }}
                            />
                            <span className="font-medium">{d.label}</span>
                        </span>
                        <span className="text-muted-foreground">
                            {((d.value / total) * 100).toFixed(0)}%
                        </span>
                    </li>
                ))}
            </ul>
        </div>
    );
}
