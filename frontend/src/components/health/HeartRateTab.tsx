import { useState } from 'react';
import {
    CartesianGrid,
    Line,
    LineChart,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
} from 'recharts';
import { Download, HeartPulse, TrendingUp } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import {
    ChartEmpty,
    ChartTooltipContent,
} from '@/components/charts/chart-utils';
import { HrZonesStrip } from '@/components/charts/HrZonesStrip';
import { useHeartRateHistory } from '@/hooks/useHeartRateHistory';
import { useHrZones } from '@/hooks/useHrZones';
import { exportHeartRateToExcel } from '@/lib/utils/excelExport';
import type { HrGranularity } from '@/types/health.types';

const RANGES = [
    { label: '24h', days: 1, granularity: 'hour' as HrGranularity },
    { label: '7d', days: 7, granularity: 'hour' as HrGranularity },
    { label: '30d', days: 30, granularity: 'day' as HrGranularity },
] as const;

function daysAgoISODate(days: number) {
    const d = new Date();
    d.setDate(d.getDate() - days);
    return d.toISOString().split('T')[0]!;
}

export function HeartRateTab() {
    const [rangeIdx, setRangeIdx] = useState(1);
    const range = RANGES[rangeIdx]!;

    const { data, isLoading } = useHeartRateHistory({
        from: daysAgoISODate(range.days),
        granularity: range.granularity,
    });
    const { data: zonesData } = useHrZones();

    const points = data?.points ?? [];
    const avg =
        points.length > 0
            ? Math.round(points.reduce((sum, p) => sum + p.hr_avg, 0) / points.length)
            : 0;
    const max = points.length > 0 ? Math.max(...points.map((p) => p.hr_max)) : 0;

    return (
        <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2 rounded-lg bg-muted p-1">
                    {RANGES.map((r, i) => (
                        <button
                            key={r.label}
                            type="button"
                            onClick={() => setRangeIdx(i)}
                            className={`rounded-md px-3 py-1 text-xs font-medium transition-colors ${
                                rangeIdx === i
                                    ? 'bg-background text-foreground shadow-sm'
                                    : 'text-muted-foreground hover:text-foreground'
                            }`}
                        >
                            {r.label}
                        </button>
                    ))}
                </div>
                <Button
                    variant="outline"
                    size="sm"
                    onClick={() => exportHeartRateToExcel(points)}
                    disabled={points.length === 0}
                >
                    <Download className="h-4 w-4" />
                    Export
                </Button>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                <Card>
                    <CardContent className="space-y-1 p-4">
                        <p className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-wider text-muted-foreground">
                            <HeartPulse className="h-3 w-3" />
                            Avg HR
                        </p>
                        <p className="text-2xl font-bold">{avg > 0 ? `${avg} bpm` : '—'}</p>
                    </CardContent>
                </Card>
                <Card>
                    <CardContent className="space-y-1 p-4">
                        <p className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-wider text-muted-foreground">
                            <TrendingUp className="h-3 w-3" />
                            Peak HR
                        </p>
                        <p className="text-2xl font-bold">{max > 0 ? `${max} bpm` : '—'}</p>
                    </CardContent>
                </Card>
                <Card className="hidden sm:block">
                    <CardContent className="space-y-1 p-4">
                        <p className="text-[11px] uppercase tracking-wider text-muted-foreground">
                            Samples
                        </p>
                        <p className="text-2xl font-bold">{points.length}</p>
                        <p className="text-xs text-muted-foreground">in this range</p>
                    </CardContent>
                </Card>
            </div>

            <Card>
                <CardHeader>
                    <CardTitle className="text-base">Heart rate trend</CardTitle>
                </CardHeader>
                <CardContent className="p-4 pt-0">
                    {isLoading ? (
                        <Skeleton className="h-[260px] w-full" />
                    ) : points.length === 0 ? (
                        <ChartEmpty
                            title="No heart rate data yet"
                            hint="Connect a device or record an activity to see HR data."
                        />
                    ) : (
                        <ResponsiveContainer width="100%" height={260}>
                            <LineChart
                                data={points}
                                margin={{ top: 5, right: 12, left: 0, bottom: 0 }}
                            >
                                <CartesianGrid stroke="hsl(var(--border))" strokeDasharray="3 3" />
                                <XAxis
                                    dataKey="bucket"
                                    stroke="hsl(var(--muted-foreground))"
                                    tickFormatter={(d) => {
                                        const date = new Date(d);
                                        return Number.isNaN(date.getTime())
                                            ? d
                                            : range.granularity === 'day'
                                              ? date.toLocaleDateString(undefined, {
                                                    month: 'short',
                                                    day: 'numeric',
                                                })
                                              : date.toLocaleTimeString(undefined, {
                                                    hour: '2-digit',
                                                });
                                    }}
                                    fontSize={11}
                                />
                                <YAxis
                                    stroke="hsl(var(--muted-foreground))"
                                    domain={['dataMin - 5', 'dataMax + 5']}
                                    fontSize={11}
                                    width={36}
                                />
                                <Tooltip
                                    cursor={{ stroke: 'hsl(var(--border))' }}
                                    content={({ payload, label }) => {
                                        if (!payload?.length) return null;
                                        return (
                                            <ChartTooltipContent
                                                label={String(label)}
                                                items={[
                                                    {
                                                        label: 'Avg HR',
                                                        value: `${payload[0]?.value} bpm`,
                                                        color: 'hsl(var(--brand-red))',
                                                    },
                                                ]}
                                            />
                                        );
                                    }}
                                />
                                <Line
                                    type="monotone"
                                    dataKey="hr_avg"
                                    stroke="hsl(var(--brand-red))"
                                    strokeWidth={2.5}
                                    dot={false}
                                />
                            </LineChart>
                        </ResponsiveContainer>
                    )}
                </CardContent>
            </Card>

            {zonesData && (
                <Card>
                    <CardHeader>
                        <CardTitle className="text-base">Heart rate zones</CardTitle>
                    </CardHeader>
                    <CardContent className="p-4 pt-0">
                        <HrZonesStrip data={zonesData} />
                    </CardContent>
                </Card>
            )}
        </div>
    );
}
