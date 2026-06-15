import { useState } from 'react';
import {
    Area,
    AreaChart,
    CartesianGrid,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
} from 'recharts';
import { Download, Plus, Scale, TrendingDown, TrendingUp } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import {
    ChartEmpty,
    ChartTooltipContent,
} from '@/components/charts/chart-utils';
import { LogWeightDialog } from './LogWeightDialog';
import { useWeightHistory } from '@/hooks/useWeightHistory';
import { exportWeightHistoryToExcel } from '@/lib/utils/excelExport';
import { formatDate } from '@/lib/utils';

const RANGES = [
    { label: '7d', days: 7 },
    { label: '30d', days: 30 },
    { label: '90d', days: 90 },
] as const;

function daysAgoISODate(days: number) {
    const d = new Date();
    d.setDate(d.getDate() - days);
    return d.toISOString().split('T')[0]!;
}

export function WeightTab() {
    const [days, setDays] = useState<7 | 30 | 90>(30);
    const range = { from: daysAgoISODate(days) };
    const { data, isLoading } = useWeightHistory(range);

    const entries = data?.entries ?? [];
    const latest = entries[entries.length - 1];
    const oldest = entries[0];
    const delta =
        latest && oldest && entries.length > 1
            ? +(latest.weight_kg - oldest.weight_kg).toFixed(1)
            : 0;

    return (
        <div className="space-y-6">
            {/* Header strip */}
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2 rounded-lg bg-muted p-1">
                    {RANGES.map((r) => (
                        <button
                            key={r.label}
                            type="button"
                            onClick={() => setDays(r.days)}
                            className={`rounded-md px-3 py-1 text-xs font-medium transition-colors ${
                                days === r.days
                                    ? 'bg-background text-foreground shadow-sm'
                                    : 'text-muted-foreground hover:text-foreground'
                            }`}
                        >
                            {r.label}
                        </button>
                    ))}
                </div>
                <div className="flex gap-2">
                    <Button
                        variant="outline"
                        size="sm"
                        onClick={() => exportWeightHistoryToExcel(entries)}
                        disabled={entries.length === 0}
                    >
                        <Download className="h-4 w-4" />
                        Export
                    </Button>
                    <LogWeightDialog defaultWeightKg={latest?.weight_kg}>
                        <Button size="sm">
                            <Plus className="h-4 w-4" />
                            Log weight
                        </Button>
                    </LogWeightDialog>
                </div>
            </div>

            {/* KPI tiles */}
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                <Card>
                    <CardContent className="space-y-1 p-4">
                        <p className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-wider text-muted-foreground">
                            <Scale className="h-3 w-3" />
                            Latest
                        </p>
                        <p className="text-2xl font-bold">
                            {latest ? `${latest.weight_kg} kg` : '—'}
                        </p>
                        {latest && (
                            <p className="text-xs text-muted-foreground">
                                {formatDate(latest.date)}
                            </p>
                        )}
                    </CardContent>
                </Card>
                <Card>
                    <CardContent className="space-y-1 p-4">
                        <p className="text-[11px] uppercase tracking-wider text-muted-foreground">
                            Change ({days}d)
                        </p>
                        <p className="flex items-center gap-1.5 text-2xl font-bold">
                            {delta !== 0 &&
                                (delta < 0 ? (
                                    <TrendingDown className="h-5 w-5 text-emerald-500" />
                                ) : (
                                    <TrendingUp className="h-5 w-5 text-orange-500" />
                                ))}
                            {delta > 0 ? '+' : ''}
                            {delta} kg
                        </p>
                    </CardContent>
                </Card>
                <Card className="hidden sm:block">
                    <CardContent className="space-y-1 p-4">
                        <p className="text-[11px] uppercase tracking-wider text-muted-foreground">
                            Entries
                        </p>
                        <p className="text-2xl font-bold">{entries.length}</p>
                        <p className="text-xs text-muted-foreground">in this range</p>
                    </CardContent>
                </Card>
            </div>

            {/* Chart */}
            <Card>
                <CardHeader>
                    <CardTitle className="text-base">Weight trend</CardTitle>
                </CardHeader>
                <CardContent className="p-4 pt-0">
                    {isLoading ? (
                        <Skeleton className="h-[260px] w-full" />
                    ) : entries.length === 0 ? (
                        <ChartEmpty
                            title="No weight logged yet"
                            hint="Tap “Log weight” to add your first entry."
                        />
                    ) : (
                        <ResponsiveContainer width="100%" height={260}>
                            <AreaChart
                                data={entries}
                                margin={{ top: 5, right: 12, left: 0, bottom: 0 }}
                            >
                                <defs>
                                    <linearGradient id="weight-fill" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="0%" stopColor="hsl(var(--primary))" stopOpacity={0.35} />
                                        <stop offset="100%" stopColor="hsl(var(--primary))" stopOpacity={0} />
                                    </linearGradient>
                                </defs>
                                <CartesianGrid stroke="hsl(var(--border))" strokeDasharray="3 3" />
                                <XAxis
                                    dataKey="date"
                                    stroke="hsl(var(--muted-foreground))"
                                    tickFormatter={(d) => formatDate(d, { month: 'short', day: 'numeric' })}
                                    fontSize={11}
                                />
                                <YAxis
                                    stroke="hsl(var(--muted-foreground))"
                                    domain={['dataMin - 1', 'dataMax + 1']}
                                    fontSize={11}
                                    width={40}
                                />
                                <Tooltip
                                    cursor={{ stroke: 'hsl(var(--border))' }}
                                    content={({ payload, label }) => {
                                        if (!payload?.length) return null;
                                        return (
                                            <ChartTooltipContent
                                                label={formatDate(String(label))}
                                                items={[
                                                    {
                                                        label: 'Weight',
                                                        value: `${payload[0]?.value} kg`,
                                                        color: 'hsl(var(--primary))',
                                                    },
                                                ]}
                                            />
                                        );
                                    }}
                                />
                                <Area
                                    type="monotone"
                                    dataKey="weight_kg"
                                    stroke="hsl(var(--primary))"
                                    strokeWidth={2.5}
                                    fill="url(#weight-fill)"
                                />
                            </AreaChart>
                        </ResponsiveContainer>
                    )}
                </CardContent>
            </Card>
        </div>
    );
}
