import { useMemo, useState } from 'react';
import CalendarHeatmap from 'react-calendar-heatmap';
import {
    Bar,
    BarChart,
    CartesianGrid,
    Cell,
    ReferenceLine,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
} from 'recharts';
import { motion } from 'framer-motion';
import {
    CheckCircle2,
    Droplets,
    Flame,
    Plus,
    Settings2,
    Sparkles,
    Target,
    TrendingUp,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { ChartEmpty, ChartTooltipContent } from '@/components/charts/chart-utils';
import { WaterGlass } from './WaterGlass';
import { LogWaterDialog } from './LogWaterDialog';
import { useWaterDay } from '@/hooks/useWaterDay';
import { useWaterHistory } from '@/hooks/useWaterHistory';
import { useLogWater } from '@/hooks/useHealthMutations';
import { cn } from '@/lib/utils';
import './water-heatmap.css';

/* The app's primary is sunrise orange — wrong for hydration UI. Every chart
 * gradient, heatmap legend swatch and accent border in the Water tab uses
 * these blues instead of `--primary` so the visuals match the semantics. */
const WATER_COLOR = 'hsl(199, 89%, 48%)';
const WATER_COLOR_DEEP = 'hsl(204, 94%, 35%)';
const WATER_TINT = 'hsla(199, 89%, 48%, 0.08)';

/* ----------------------------------------------------------------------------
 * Range presets — drive both the segmented control and the date range we
 * pass to the backend.
 * -------------------------------------------------------------------------- */
type RangeKey = 'today' | 'week' | 'month' | 'year';

const RANGES: Array<{ key: RangeKey; label: string; days: number }> = [
    { key: 'today', label: 'Today', days: 1 },
    { key: 'week', label: 'Week', days: 7 },
    { key: 'month', label: 'Month', days: 30 },
    { key: 'year', label: 'Year', days: 365 },
];

const QUICK_ADDS = [
    { ml: 150, label: 'Sip', subtitle: '150 ml', icon: '💧' },
    { ml: 250, label: 'Glass', subtitle: '250 ml', icon: '🥛' },
    { ml: 500, label: 'Bottle', subtitle: '500 ml', icon: '🍶' },
    { ml: 750, label: 'Large', subtitle: '750 ml', icon: '🧴' },
] as const;

function todayISO() {
    return new Date().toISOString().split('T')[0]!;
}

function daysAgoISO(days: number) {
    const d = new Date();
    d.setDate(d.getDate() - days);
    return d.toISOString().split('T')[0]!;
}

/* ----------------------------------------------------------------------------
 * Main component
 * -------------------------------------------------------------------------- */
export function WaterTab() {
    const [range, setRange] = useState<RangeKey>('today');
    const [pulseAmount, setPulseAmount] = useState<number | null>(null);

    // Live "today" snapshot — always fetched regardless of selected range so
    // the quick-add tiles + small "today" KPI in the hero stay accurate.
    const { data: todayData, isLoading: todayLoading } = useWaterDay();
    const logWater = useLogWater();

    // History query — sized to the active range.
    const historyRange = useMemo(() => {
        const today = todayISO();
        const days = RANGES.find((r) => r.key === range)?.days ?? 30;
        // For 'today' we still fetch a 7-day strip so we can render the mini
        // history bar; otherwise we honor the chosen window.
        return { from: daysAgoISO(days === 1 ? 6 : days - 1), to: today };
    }, [range]);
    const { data: history, isLoading: historyLoading } = useWaterHistory(historyRange);

    const handleQuickAdd = async (ml: number) => {
        setPulseAmount(ml);
        try {
            await logWater.mutateAsync({ date: todayISO(), ml });
        } catch {
            // The mutation hook surfaces the error toast already
        } finally {
            setTimeout(() => setPulseAmount(null), 600);
        }
    };

    return (
        <div className="space-y-6">
            {/* Range selector — Apple-Health style segmented control */}
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                    <h2 className="text-xl font-semibold tracking-tight">
                        Hydration
                    </h2>
                    <p className="text-sm text-muted-foreground">
                        {range === 'today'
                            ? 'Track how much water you drink today.'
                            : `Showing the last ${range === 'week' ? '7 days' : range === 'month' ? '30 days' : 'year'}.`}
                    </p>
                </div>
                <SegmentedControl value={range} onChange={setRange} />
            </div>

            {/* Hero block changes per range */}
            {range === 'today' ? (
                <>
                    <TodayHero
                        isLoading={todayLoading}
                        percent={todayData?.percent_complete ?? 0}
                        totalMl={todayData?.total_ml ?? 0}
                        goalMl={todayData?.goal_ml ?? 2000}
                        glasses={todayData?.glasses_consumed ?? 0}
                        goalGlasses={todayData?.goal_glasses ?? 8}
                    />
                    {/* Always-visible 7-day bar chart so users see their recent log
                     *  without having to switch to the Week tab. */}
                    <WaterLogChart
                        title="Last 7 days"
                        rangeKey="week"
                        isLoading={historyLoading}
                        entries={history?.entries ?? []}
                        goalMl={history?.goal_ml ?? 2000}
                    />
                </>
            ) : (
                <RangeHero
                    rangeKey={range}
                    isLoading={historyLoading}
                    entries={history?.entries ?? []}
                    goalMl={history?.goal_ml ?? 2000}
                    goalGlasses={history?.goal_glasses ?? 8}
                />
            )}

            {/* Quick add — always visible because it works for any range */}
            <Card>
                <CardHeader className="pb-3">
                    <CardTitle className="flex items-center gap-2 text-base">
                        <Plus className="h-4 w-4" style={{ color: WATER_COLOR }} />
                        Quick add
                        <span className="text-xs font-normal text-muted-foreground">
                            · adds to today
                        </span>
                    </CardTitle>
                </CardHeader>
                <CardContent className="grid grid-cols-2 gap-3 p-4 pt-0 sm:grid-cols-4">
                    {QUICK_ADDS.map((q) => {
                        const isPulsing = pulseAmount === q.ml;
                        return (
                            <motion.button
                                key={q.ml}
                                type="button"
                                onClick={() => handleQuickAdd(q.ml)}
                                disabled={logWater.isPending}
                                whileTap={{ scale: 0.96 }}
                                whileHover={{ y: -2 }}
                                onMouseEnter={(e) => {
                                    e.currentTarget.style.borderColor = `${WATER_COLOR}66`;
                                    e.currentTarget.style.backgroundColor = `${WATER_COLOR}14`;
                                }}
                                onMouseLeave={(e) => {
                                    e.currentTarget.style.borderColor = '';
                                    e.currentTarget.style.backgroundColor = '';
                                }}
                                className={cn(
                                    'group relative flex flex-col items-center gap-1.5 overflow-hidden rounded-xl border-2 border-border bg-card p-4 text-center transition-all',
                                    'hover:shadow-elevated',
                                    'disabled:cursor-not-allowed disabled:opacity-60',
                                )}
                            >
                                {isPulsing && (
                                    <motion.span
                                        className="absolute inset-0 rounded-xl"
                                        style={{ backgroundColor: `${WATER_COLOR}33` }}
                                        initial={{ opacity: 0.7, scale: 0.6 }}
                                        animate={{ opacity: 0, scale: 1.4 }}
                                        transition={{ duration: 0.6, ease: 'easeOut' }}
                                    />
                                )}
                                <span className="text-3xl" aria-hidden>
                                    {q.icon}
                                </span>
                                <span className="text-sm font-semibold">+{q.label}</span>
                                <span className="text-xs text-muted-foreground">
                                    {q.subtitle}
                                </span>
                            </motion.button>
                        );
                    })}
                    <LogWaterDialog>
                        <button
                            type="button"
                            className="col-span-2 flex items-center justify-center gap-2 rounded-xl border-2 border-dashed border-border bg-transparent p-3 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground sm:col-span-4"
                            onMouseEnter={(e) =>
                                (e.currentTarget.style.borderColor = `${WATER_COLOR}66`)
                            }
                            onMouseLeave={(e) =>
                                (e.currentTarget.style.borderColor = '')
                            }
                        >
                            <Settings2 className="h-4 w-4" />
                            Custom amount
                        </button>
                    </LogWaterDialog>
                </CardContent>
            </Card>

            {/* Heatmap — bigger now, always visible. Sizes itself to the range. */}
            <HeatmapCard
                rangeKey={range}
                entries={history?.entries ?? []}
                goalGlasses={history?.goal_glasses ?? 8}
                isLoading={historyLoading}
            />
        </div>
    );
}

/* ============================================================================
 * Today hero — big animated glass + KPI panel
 * ========================================================================== */
function TodayHero({
    isLoading,
    percent,
    totalMl,
    goalMl,
    glasses,
    goalGlasses,
}: {
    isLoading: boolean;
    percent: number;
    totalMl: number;
    goalMl: number;
    glasses: number;
    goalGlasses: number;
}) {
    return (
        <Card className="overflow-hidden">
            <div className="grid gap-6 p-6 sm:p-8 lg:grid-cols-[auto_1fr] lg:gap-10">
                {isLoading ? (
                    <Skeleton className="h-64 w-44" />
                ) : (
                    <WaterGlass percent={percent} totalMl={totalMl} goalMl={goalMl} />
                )}

                <div className="flex flex-col justify-between gap-6">
                    <div className="space-y-4">
                        <div>
                            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                                Today's hydration
                            </p>
                            <h2 className="mt-1 text-3xl font-bold tracking-tight">
                                {percent}% of goal
                            </h2>
                        </div>

                        <div className="relative h-2 w-full overflow-hidden rounded-full bg-muted">
                            <motion.div
                                className="h-full rounded-full"
                                style={{
                                    background: `linear-gradient(90deg, ${WATER_COLOR}, ${WATER_COLOR_DEEP})`,
                                }}
                                initial={{ width: 0 }}
                                animate={{ width: `${Math.min(100, percent)}%` }}
                                transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
                            />
                        </div>

                        <div className="grid grid-cols-3 gap-3">
                            <KpiTile
                                icon={<Droplets className="h-4 w-4" />}
                                label="Glasses"
                                value={`${glasses}`}
                                sub={`of ${goalGlasses}`}
                                tone="water"
                            />
                            <KpiTile
                                icon={<Target className="h-4 w-4" />}
                                label="Daily goal"
                                value={`${(goalMl / 1000).toFixed(1)}L`}
                                sub={`${goalMl} ml`}
                                tone="sky"
                            />
                            <KpiTile
                                icon={<TrendingUp className="h-4 w-4" />}
                                label="Remaining"
                                value={
                                    percent >= 100
                                        ? '✓'
                                        : `${(Math.max(0, goalMl - totalMl) / 1000).toFixed(1)}L`
                                }
                                sub={percent >= 100 ? 'goal met' : 'to go'}
                                tone="emerald"
                            />
                        </div>
                    </div>

                    <p className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                        <Sparkles className="h-3 w-3" style={{ color: WATER_COLOR }} />
                        Tip: ~250 ml every hour you're awake hits 2 L easily.
                    </p>
                </div>
            </div>
        </Card>
    );
}

/* ============================================================================
 * Range hero — chart + 4 KPIs covering the selected window
 * ========================================================================== */
function RangeHero({
    rangeKey,
    isLoading,
    entries,
    goalMl,
    goalGlasses,
}: {
    rangeKey: RangeKey;
    isLoading: boolean;
    entries: Array<{ date: string; total_ml: number; glasses: number; percent: number }>;
    goalMl: number;
    goalGlasses: number;
}) {
    const dense = useMemo(() => denseSeries(entries, rangeKey), [entries, rangeKey]);

    const stats = useMemo(() => {
        if (dense.length === 0) {
            return { avg: 0, total: 0, hits: 0, best: 0 };
        }
        const total = dense.reduce((sum, d) => sum + d.total_ml, 0);
        const hits = dense.filter((d) => d.total_ml >= goalMl).length;
        const avg = Math.round(total / dense.length);
        const best = dense.reduce(
            (max, d) => (d.total_ml > max ? d.total_ml : max),
            0,
        );
        return { avg, total, hits, best };
    }, [dense, goalMl]);

    const rangeLabel = rangeKey === 'week' ? 'week' : rangeKey === 'month' ? 'month' : 'year';

    return (
        <Card>
            <CardHeader className="pb-2">
                <CardTitle className="flex items-center justify-between text-base">
                    <span className="capitalize">Last {rangeLabel}</span>
                    <span className="text-xs font-normal text-muted-foreground">
                        Goal: {(goalMl / 1000).toFixed(1)} L · {goalGlasses} glasses
                    </span>
                </CardTitle>
            </CardHeader>
            <CardContent className="space-y-5 p-5 pt-0">
                {/* KPI strip */}
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                    <KpiTile
                        icon={<Droplets className="h-4 w-4" />}
                        label="Daily avg"
                        value={`${(stats.avg / 1000).toFixed(2)}L`}
                        sub={`${stats.avg} ml`}
                        tone="water"
                    />
                    <KpiTile
                        icon={<CheckCircle2 className="h-4 w-4" />}
                        label="Goal hits"
                        value={`${stats.hits}`}
                        sub={`of ${dense.length} days`}
                        tone="emerald"
                    />
                    <KpiTile
                        icon={<TrendingUp className="h-4 w-4" />}
                        label="Best day"
                        value={`${(stats.best / 1000).toFixed(2)}L`}
                        tone="sky"
                    />
                    <KpiTile
                        icon={<Target className="h-4 w-4" />}
                        label="Total"
                        value={`${(stats.total / 1000).toFixed(1)}L`}
                        sub={`${rangeLabel}'s intake`}
                        tone="water"
                    />
                </div>

                <WaterBarChart
                    rangeKey={rangeKey}
                    isLoading={isLoading}
                    dense={dense}
                    goalMl={goalMl}
                />
            </CardContent>
        </Card>
    );
}

/* ============================================================================
 * Standalone bar-chart card — used on the Today view so the recent log is
 * always visible without switching tabs.
 * ========================================================================== */
function WaterLogChart({
    title,
    rangeKey,
    isLoading,
    entries,
    goalMl,
}: {
    title: string;
    rangeKey: RangeKey;
    isLoading: boolean;
    entries: Array<{ date: string; total_ml: number; glasses: number; percent: number }>;
    goalMl: number;
}) {
    const dense = useMemo(() => denseSeries(entries, rangeKey), [entries, rangeKey]);
    return (
        <Card>
            <CardHeader className="pb-3">
                <CardTitle className="flex items-center justify-between text-base">
                    <span className="flex items-center gap-2">
                        <Droplets className="h-4 w-4" style={{ color: WATER_COLOR }} />
                        {title}
                    </span>
                    <span className="text-xs font-normal text-muted-foreground">
                        Goal: {(goalMl / 1000).toFixed(1)} L
                    </span>
                </CardTitle>
            </CardHeader>
            <CardContent className="p-5 pt-0">
                <WaterBarChart
                    rangeKey={rangeKey}
                    isLoading={isLoading}
                    dense={dense}
                    goalMl={goalMl}
                />
            </CardContent>
        </Card>
    );
}

/* ----------------------------------------------------------------------------
 * Inner bar chart — pure presentation, shared by RangeHero and WaterLogChart.
 *
 * Adds:
 *   - dashed `ReferenceLine` at the daily goal so users instantly see which
 *     days hit the target.
 *   - per-bar coloring: today's bar is full primary, past days that hit the
 *     goal are emerald, days under goal use the muted primary gradient.
 * -------------------------------------------------------------------------- */
function WaterBarChart({
    rangeKey,
    isLoading,
    dense,
    goalMl,
}: {
    rangeKey: RangeKey;
    isLoading: boolean;
    dense: Array<{ date: string; label: string; total_ml: number; percent: number }>;
    goalMl: number;
}) {
    if (isLoading) return <Skeleton className="h-64 w-full" />;
    if (dense.length === 0) {
        return (
            <ChartEmpty
                title="Nothing logged yet"
                hint="Tap a quick-add tile below to start tracking."
            />
        );
    }

    const today = todayISO();

    return (
        <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
                <BarChart data={dense} margin={{ top: 8, right: 8, bottom: 0, left: -10 }}>
                    <defs>
                        <linearGradient id="water-bar-default" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor={WATER_COLOR} stopOpacity={0.95} />
                            <stop offset="100%" stopColor={WATER_COLOR_DEEP} stopOpacity={0.65} />
                        </linearGradient>
                        <linearGradient id="water-bar-success" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="hsl(142 71% 45%)" stopOpacity={0.95} />
                            <stop offset="100%" stopColor="hsl(142 71% 45%)" stopOpacity={0.55} />
                        </linearGradient>
                    </defs>
                    <CartesianGrid stroke="hsl(var(--border))" strokeDasharray="3 3" vertical={false} />
                    <XAxis
                        dataKey="label"
                        tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }}
                        axisLine={false}
                        tickLine={false}
                        interval={rangeKey === 'year' ? 30 : rangeKey === 'month' ? 4 : 0}
                    />
                    <YAxis
                        tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }}
                        axisLine={false}
                        tickLine={false}
                        width={36}
                        tickFormatter={(v: number) => `${(v / 1000).toFixed(1)}L`}
                    />
                    <Tooltip
                        cursor={{ fill: WATER_TINT }}
                        content={({ active, payload }) => {
                            if (!active || !payload?.length) return null;
                            const p = payload[0]!.payload as {
                                label: string;
                                total_ml: number;
                                percent: number;
                                date: string;
                            };
                            return (
                                <ChartTooltipContent
                                    label={p.date === today ? `Today · ${p.label}` : p.label}
                                    items={[
                                        {
                                            label: 'Intake',
                                            value: `${(p.total_ml / 1000).toFixed(2)} L`,
                                            color: WATER_COLOR,
                                        },
                                        {
                                            label: 'Goal',
                                            value: `${p.percent}%`,
                                            color: 'hsl(var(--muted-foreground))',
                                        },
                                    ]}
                                />
                            );
                        }}
                    />
                    <ReferenceLine
                        y={goalMl}
                        stroke="hsl(var(--muted-foreground))"
                        strokeDasharray="4 4"
                        strokeOpacity={0.6}
                        label={{
                            value: 'Goal',
                            position: 'right',
                            fill: 'hsl(var(--muted-foreground))',
                            fontSize: 10,
                        }}
                    />
                    <Bar
                        dataKey="total_ml"
                        radius={[4, 4, 0, 0]}
                        maxBarSize={rangeKey === 'year' ? 4 : 32}
                    >
                        {dense.map((d) => {
                            const fill =
                                d.total_ml >= goalMl
                                    ? 'url(#water-bar-success)'
                                    : 'url(#water-bar-default)';
                            // Outline today's bar so it pops in the recent strip
                            const stroke = d.date === today ? WATER_COLOR_DEEP : 'transparent';
                            return (
                                <Cell
                                    key={d.date}
                                    fill={fill}
                                    stroke={stroke}
                                    strokeWidth={d.date === today ? 1.5 : 0}
                                />
                            );
                        })}
                    </Bar>
                </BarChart>
            </ResponsiveContainer>
        </div>
    );
}

/* ============================================================================
 * Heatmap — bigger and now responsive to the selected range.
 *   - week  → 4 weeks of context
 *   - month → 12 weeks (~3 months)
 *   - year  → full 52 weeks
 *   - today → 12 weeks (gives the user a sense of recent streaks)
 * ========================================================================== */
function HeatmapCard({
    rangeKey,
    entries,
    goalGlasses,
    isLoading,
}: {
    rangeKey: RangeKey;
    entries: Array<{ date: string; total_ml: number; glasses: number; percent: number }>;
    goalGlasses: number;
    isLoading: boolean;
}) {
    const totalDays = rangeKey === 'year' ? 365 : rangeKey === 'month' ? 84 : 84;

    const heatmapValues = useMemo(() => {
        const byDate = new Map(entries.map((e) => [e.date, e]));
        const out: Array<{ date: string; count: number }> = [];
        const end = new Date();
        for (let i = totalDays - 1; i >= 0; i--) {
            const d = new Date(end);
            d.setDate(end.getDate() - i);
            const iso = d.toISOString().split('T')[0]!;
            out.push({ date: iso, count: byDate.get(iso)?.glasses ?? 0 });
        }
        return out;
    }, [entries, totalDays]);

    const startDate = useMemo(() => {
        const d = new Date();
        d.setDate(d.getDate() - totalDays);
        return d;
    }, [totalDays]);

    const labelText =
        rangeKey === 'year'
            ? 'Hydration streak (last 365 days)'
            : rangeKey === 'month'
                ? 'Hydration streak (last 12 weeks)'
                : rangeKey === 'week'
                    ? 'Hydration streak (last 12 weeks)'
                    : 'Hydration streak (last 12 weeks)';

    return (
        <Card>
            <CardHeader className="pb-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                    <CardTitle className="flex items-center gap-2 text-base">
                        <Flame className="h-4 w-4 text-orange-500" />
                        {labelText}
                    </CardTitle>
                    <HeatmapLegend goalGlasses={goalGlasses} />
                </div>
            </CardHeader>
            <CardContent className="px-4 pb-5 pt-1 sm:px-5">
                {isLoading ? (
                    <Skeleton className="h-40 w-full" />
                ) : (
                    <div
                        className={cn(
                            'water-heatmap-wrapper',
                            rangeKey === 'year' ? 'is-year' : 'is-default',
                        )}
                    >
                        <CalendarHeatmap
                            startDate={startDate}
                            endDate={new Date()}
                            values={heatmapValues}
                            showWeekdayLabels
                            gutterSize={4}
                            classForValue={(value) => {
                                if (!value || value.count === 0) return 'color-empty';
                                if (value.count >= goalGlasses) return 'color-scale-4';
                                if (value.count >= goalGlasses * 0.75) return 'color-scale-3';
                                if (value.count >= goalGlasses * 0.5) return 'color-scale-2';
                                return 'color-scale-1';
                            }}
                            titleForValue={(value) =>
                                value && value.date
                                    ? `${value.date}: ${value.count} ${value.count === 1 ? 'glass' : 'glasses'}`
                                    : 'No data'
                            }
                        />
                    </div>
                )}
            </CardContent>
        </Card>
    );
}

/* ============================================================================
 * Small primitives
 * ========================================================================== */

function SegmentedControl({
    value,
    onChange,
}: {
    value: RangeKey;
    onChange: (next: RangeKey) => void;
}) {
    return (
        <div className="inline-flex h-10 items-center rounded-lg bg-muted p-1">
            {RANGES.map((r) => {
                const active = r.key === value;
                return (
                    <button
                        key={r.key}
                        type="button"
                        onClick={() => onChange(r.key)}
                        className={cn(
                            'relative rounded-md px-3 py-1.5 text-sm font-medium transition-colors',
                            active
                                ? 'text-foreground'
                                : 'text-muted-foreground hover:text-foreground',
                        )}
                    >
                        {active && (
                            <motion.span
                                layoutId="water-range-pill"
                                className="absolute inset-0 rounded-md bg-background shadow-sm"
                                transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                            />
                        )}
                        <span className="relative">{r.label}</span>
                    </button>
                );
            })}
        </div>
    );
}

function KpiTile({
    icon,
    label,
    value,
    sub,
    tone,
}: {
    icon: React.ReactNode;
    label: string;
    value: string;
    sub?: string;
    tone: 'water' | 'sky' | 'emerald';
}) {
    // 'water' is the deep brand water-blue (matches the glass).
    const toneStyle: React.CSSProperties =
        tone === 'water'
            ? { backgroundColor: `${WATER_COLOR}1A`, color: WATER_COLOR_DEEP }
            : {};
    const toneClasses =
        tone === 'water'
            ? ''
            : tone === 'sky'
                ? 'bg-sky-500/10 text-sky-600 dark:text-sky-400'
                : 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400';

    return (
        <div className="space-y-1.5 rounded-xl border border-border/60 bg-card p-3">
            <span
                className={cn(
                    'inline-flex h-7 w-7 items-center justify-center rounded-lg',
                    toneClasses,
                )}
                style={toneStyle}
            >
                {icon}
            </span>
            <div>
                <p className="text-lg font-bold leading-tight tabular-nums">{value}</p>
                <p className="text-[11px] text-muted-foreground">
                    {label}
                    {sub && <span> · {sub}</span>}
                </p>
            </div>
        </div>
    );
}

function HeatmapLegend({ goalGlasses }: { goalGlasses: number }) {
    const tiers = [
        { key: 'empty', color: undefined, className: 'bg-muted' },
        { key: '1', color: `${WATER_COLOR}40` },
        { key: '2', color: `${WATER_COLOR}73` },
        { key: '3', color: `${WATER_COLOR}B3` },
        { key: '4', color: WATER_COLOR },
    ];
    return (
        <div className="hidden items-center gap-1.5 text-[10px] text-muted-foreground sm:flex">
            <span>Less</span>
            <div className="flex gap-0.5">
                {tiers.map((t) => (
                    <span
                        key={t.key}
                        className={cn(
                            'inline-block h-3 w-3 rounded-sm',
                            t.className,
                        )}
                        style={t.color ? { backgroundColor: t.color } : undefined}
                    />
                ))}
            </div>
            <span>{goalGlasses}+ glasses</span>
        </div>
    );
}

/* ----------------------------------------------------------------------------
 * Helpers
 * -------------------------------------------------------------------------- */

/**
 * Convert a sparse list of water entries from the API into a continuous,
 * day-by-day series. The chart needs a dense series so missing days show as
 * 0 bars instead of being silently skipped.
 */
function denseSeries(
    entries: Array<{ date: string; total_ml: number; glasses: number; percent: number }>,
    rangeKey: RangeKey,
) {
    if (rangeKey === 'today') return [];

    const days = rangeKey === 'week' ? 7 : rangeKey === 'month' ? 30 : 365;
    const byDate = new Map(entries.map((e) => [e.date, e]));
    const today = new Date();

    const series: Array<{
        date: string;
        label: string;
        total_ml: number;
        percent: number;
    }> = [];

    for (let i = days - 1; i >= 0; i--) {
        const d = new Date(today);
        d.setDate(today.getDate() - i);
        const iso = d.toISOString().split('T')[0]!;
        const entry = byDate.get(iso);

        let label: string;
        if (rangeKey === 'week') {
            label = d.toLocaleDateString(undefined, { weekday: 'short' });
        } else if (rangeKey === 'month') {
            label = d.toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
        } else {
            label = d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
        }

        series.push({
            date: iso,
            label,
            total_ml: entry?.total_ml ?? 0,
            percent: entry?.percent ?? 0,
        });
    }

    return series;
}
