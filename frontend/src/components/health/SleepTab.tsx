import { useMemo, useState } from 'react';
import {
    Bar,
    BarChart,
    CartesianGrid,
    Cell,
    ComposedChart,
    Line,
    ReferenceLine,
    ResponsiveContainer,
    Scatter,
    ScatterChart,
    Tooltip,
    XAxis,
    YAxis,
    ZAxis,
} from 'recharts';
import { motion } from 'framer-motion';
import {
    Award,
    BedDouble,
    Clock,
    Download,
    Moon,
    Plus,
    Sparkles,
    Sunrise,
    Target,
    TrendingUp,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import {
    ChartEmpty,
    ChartTooltipContent,
} from '@/components/charts/chart-utils';
import { LogSleepDialog } from './LogSleepDialog';
import { useSleepHistory } from '@/hooks/useSleepHistory';
import { exportSleepHistoryToExcel } from '@/lib/utils/excelExport';
import { cn, formatDate } from '@/lib/utils';
import type { SleepSession } from '@/types/health.types';

/* ----------------------------------------------------------------------------
 * Sleep gets its own indigo/violet palette so it reads as "night/rest" while
 * the app's primary stays sunrise orange.
 * -------------------------------------------------------------------------- */
const SLEEP_COLOR = 'hsl(243, 75%, 65%)';        // indigo-500
const SLEEP_COLOR_DEEP = 'hsl(244, 55%, 41%)';   // indigo-700
const SLEEP_TINT = 'hsla(243, 75%, 65%, 0.10)';
const SCORE_COLOR = 'hsl(174, 72%, 56%)';        // teal — for the score line
const GOAL_HOURS = 8;

type RangeKey = 'today' | 'week' | 'month' | 'year';

const RANGES: Array<{ key: RangeKey; label: string; days: number }> = [
    { key: 'today', label: 'Today', days: 7 },   // shows last night + 7d strip
    { key: 'week', label: 'Week', days: 7 },
    { key: 'month', label: 'Month', days: 30 },
    { key: 'year', label: 'Year', days: 365 },
];

function todayISO() {
    return new Date().toISOString().split('T')[0]!;
}
function daysAgoISO(days: number) {
    const d = new Date();
    d.setDate(d.getDate() - days);
    return d.toISOString().split('T')[0]!;
}

/** Hours-with-minutes string ("7h 45m"). */
function fmtHours(minutes: number) {
    if (minutes <= 0) return '—';
    const h = Math.floor(minutes / 60);
    const m = Math.round(minutes - h * 60);
    if (h === 0) return `${m}m`;
    if (m === 0) return `${h}h`;
    return `${h}h ${m}m`;
}

/** Local-time decimal hour ("23.5" for 11:30 PM) — used for the bedtime scatter. */
function localHourDecimal(iso: string) {
    const d = new Date(iso);
    return d.getHours() + d.getMinutes() / 60;
}

/* ============================================================================
 * Main component
 * ========================================================================== */
export function SleepTab() {
    const [range, setRange] = useState<RangeKey>('week');

    const fromDate = useMemo(() => {
        const days = RANGES.find((r) => r.key === range)?.days ?? 30;
        return daysAgoISO(days);
    }, [range]);

    const { data, isLoading } = useSleepHistory({ from: fromDate });
    const sessions = data?.sessions ?? [];

    /* ---- Stats ---------------------------------------------------------- */
    const stats = useMemo(() => buildStats(sessions), [sessions]);

    /* ---- Last-night session (for the hero card) ------------------------- */
    const lastNight = sessions.length > 0 ? sessions[sessions.length - 1] : null;

    /* ---- Chart data: dense series, one row per night in the window ------ */
    const dense = useMemo(() => {
        const days = RANGES.find((r) => r.key === range)?.days ?? 30;
        return densifyByDate(sessions, days);
    }, [sessions, range]);

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                    <h2 className="text-xl font-semibold tracking-tight">Sleep</h2>
                    <p className="text-sm text-muted-foreground">
                        {range === 'today'
                            ? 'Your most recent night and the past week of sleep.'
                            : `Showing the last ${range === 'week' ? '7 days' : range === 'month' ? '30 days' : 'year'}.`}
                    </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                    <SegmentedControl value={range} onChange={setRange} />
                    <div className="flex gap-2">
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={() => exportSleepHistoryToExcel(sessions)}
                            disabled={sessions.length === 0}
                        >
                            <Download className="h-4 w-4" />
                            Export
                        </Button>
                        <LogSleepDialog>
                            <Button
                                size="sm"
                                className="bg-indigo-500 text-white hover:bg-indigo-500/90"
                            >
                                <Plus className="h-4 w-4" />
                                Log sleep
                            </Button>
                        </LogSleepDialog>
                    </div>
                </div>
            </div>

            {/* Hero — last-night card OR range KPIs */}
            {range === 'today' ? (
                <LastNightHero session={lastNight} isLoading={isLoading} />
            ) : (
                <RangeKpiStrip stats={stats} sessionCount={sessions.length} rangeKey={range} />
            )}

            {/* Combined duration + score chart */}
            <Card>
                <CardHeader className="pb-2">
                    <CardTitle className="flex items-center justify-between text-base">
                        <span className="flex items-center gap-2">
                            <BedDouble className="h-4 w-4" style={{ color: SLEEP_COLOR }} />
                            Duration & quality
                        </span>
                        <ChartLegend />
                    </CardTitle>
                </CardHeader>
                <CardContent className="p-5 pt-0">
                    {isLoading ? (
                        <Skeleton className="h-72 w-full" />
                    ) : dense.length === 0 || dense.every((d) => d.hours === 0) ? (
                        <ChartEmpty
                            title="No sleep logged yet"
                            hint='Tap "Log sleep" to add your first night.'
                        />
                    ) : (
                        <DurationScoreChart dense={dense} rangeKey={range} />
                    )}
                </CardContent>
            </Card>

            {/* Bedtime / wake time consistency scatter */}
            <Card>
                <CardHeader className="pb-2">
                    <CardTitle className="flex items-center gap-2 text-base">
                        <Clock className="h-4 w-4" style={{ color: SLEEP_COLOR }} />
                        Sleep schedule
                        <span className="text-xs font-normal text-muted-foreground">
                            · how consistent your bedtimes are
                        </span>
                    </CardTitle>
                </CardHeader>
                <CardContent className="p-5 pt-0">
                    {isLoading ? (
                        <Skeleton className="h-60 w-full" />
                    ) : sessions.length === 0 ? (
                        <ChartEmpty
                            title="No schedule data"
                            hint="Log a few nights and we'll show your bedtime drift here."
                        />
                    ) : (
                        <BedtimeScatter sessions={sessions} />
                    )}
                </CardContent>
            </Card>
        </div>
    );
}

/* ============================================================================
 * Stats helpers
 * ========================================================================== */
function buildStats(sessions: SleepSession[]) {
    if (sessions.length === 0) {
        return { avgMin: 0, avgScore: 0, bestMin: 0, hits: 0, total: sessions.length };
    }
    const total = sessions.reduce((s, x) => s + x.duration_min, 0);
    const avgMin = Math.round(total / sessions.length);
    const withScore = sessions.filter((s): s is SleepSession & { score: number } =>
        typeof s.score === 'number' && s.score > 0,
    );
    const avgScore = withScore.length > 0
        ? Math.round(withScore.reduce((s, x) => s + x.score, 0) / withScore.length)
        : 0;
    const bestMin = sessions.reduce(
        (max, x) => (x.duration_min > max ? x.duration_min : max),
        0,
    );
    const hits = sessions.filter((s) => s.duration_min >= GOAL_HOURS * 60).length;
    return { avgMin, avgScore, bestMin, hits, total: sessions.length };
}

/** Build a continuous one-row-per-day series for the last N days. Missing
 *  nights show as zero bars so the trend stays readable. */
function densifyByDate(sessions: SleepSession[], days: number) {
    // If the user has multiple sessions on the same date (e.g. a nap), sum them.
    const byDate = new Map<string, { hours: number; score: number; scoreCount: number }>();
    for (const s of sessions) {
        const bucket = byDate.get(s.date) ?? { hours: 0, score: 0, scoreCount: 0 };
        bucket.hours += s.duration_min / 60;
        if (typeof s.score === 'number' && s.score > 0) {
            bucket.score += s.score;
            bucket.scoreCount += 1;
        }
        byDate.set(s.date, bucket);
    }

    const out: Array<{
        date: string;
        label: string;
        hours: number;
        score: number | null;
    }> = [];
    const today = new Date();
    for (let i = days - 1; i >= 0; i--) {
        const d = new Date(today);
        d.setDate(today.getDate() - i);
        const iso = d.toISOString().split('T')[0]!;
        const bucket = byDate.get(iso);
        const label = days <= 7
            ? d.toLocaleDateString(undefined, { weekday: 'short' })
            : days <= 30
                ? d.toLocaleDateString(undefined, { day: 'numeric', month: 'short' })
                : d.toLocaleDateString(undefined, { month: 'short' });
        out.push({
            date: iso,
            label,
            hours: bucket ? +bucket.hours.toFixed(2) : 0,
            score: bucket && bucket.scoreCount > 0
                ? Math.round(bucket.score / bucket.scoreCount)
                : null,
        });
    }
    return out;
}

/* ============================================================================
 * Hero — last night card
 * ========================================================================== */
function LastNightHero({
    session,
    isLoading,
}: {
    session: SleepSession | null;
    isLoading: boolean;
}) {
    if (isLoading) {
        return (
            <Card className="overflow-hidden">
                <Skeleton className="h-48 w-full" />
            </Card>
        );
    }
    if (!session) {
        return (
            <Card>
                <CardContent className="flex flex-col items-center gap-2 p-8 text-center">
                    <Moon className="h-8 w-8 text-muted-foreground" />
                    <p className="font-medium">No sleep logged yet</p>
                    <p className="text-sm text-muted-foreground">
                        Tap "Log sleep" above to record your first night.
                    </p>
                </CardContent>
            </Card>
        );
    }

    const hours = session.duration_min / 60;
    const pct = Math.min(100, Math.round((hours / GOAL_HOURS) * 100));
    const start = new Date(session.start_at);
    const end = new Date(session.end_at);
    const fmtTime = (d: Date) => d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });

    return (
        <Card className="overflow-hidden">
            <div className="grid gap-6 p-6 sm:p-8 lg:grid-cols-[1.2fr_1fr] lg:gap-10">
                {/* Left — duration + ring */}
                <div className="space-y-4">
                    <div>
                        <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                            Last night
                        </p>
                        <h2 className="mt-1 flex items-baseline gap-2 text-4xl font-bold tracking-tight">
                            {fmtHours(session.duration_min)}
                            <span className="text-base font-medium text-muted-foreground">
                                of sleep
                            </span>
                        </h2>
                    </div>

                    {/* Linear goal progress */}
                    <div className="space-y-1.5">
                        <div className="flex items-center justify-between text-xs text-muted-foreground">
                            <span>Goal: {GOAL_HOURS}h</span>
                            <span className="font-semibold text-foreground">
                                {pct}%
                            </span>
                        </div>
                        <div className="relative h-2 w-full overflow-hidden rounded-full bg-muted">
                            <motion.div
                                className="h-full rounded-full"
                                style={{
                                    background: `linear-gradient(90deg, ${SLEEP_COLOR}, ${SLEEP_COLOR_DEEP})`,
                                }}
                                initial={{ width: 0 }}
                                animate={{ width: `${pct}%` }}
                                transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
                            />
                        </div>
                    </div>

                    {/* Bedtime / wake row */}
                    <div className="grid grid-cols-2 gap-3">
                        <div className="rounded-lg border border-border/60 bg-card p-3">
                            <p className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-wider text-muted-foreground">
                                <Moon className="h-3 w-3" />
                                Bedtime
                            </p>
                            <p className="mt-0.5 text-lg font-bold tabular-nums">
                                {fmtTime(start)}
                            </p>
                        </div>
                        <div className="rounded-lg border border-border/60 bg-card p-3">
                            <p className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-wider text-muted-foreground">
                                <Sunrise className="h-3 w-3" />
                                Wake
                            </p>
                            <p className="mt-0.5 text-lg font-bold tabular-nums">
                                {fmtTime(end)}
                            </p>
                        </div>
                    </div>
                </div>

                {/* Right — score gauge */}
                <ScoreGauge score={session.score} />
            </div>
        </Card>
    );
}

/** Circular SVG gauge for the sleep quality score. */
function ScoreGauge({ score }: { score: number | null }) {
    const safeScore = score ?? 0;
    const radius = 70;
    const circumference = 2 * Math.PI * radius;
    const dashoffset = circumference * (1 - safeScore / 100);

    return (
        <div className="flex flex-col items-center justify-center gap-2">
            <div className="relative">
                <svg width="180" height="180" viewBox="0 0 180 180">
                    <circle
                        cx="90"
                        cy="90"
                        r={radius}
                        fill="none"
                        stroke="hsl(var(--muted))"
                        strokeWidth="12"
                    />
                    <motion.circle
                        cx="90"
                        cy="90"
                        r={radius}
                        fill="none"
                        stroke={SCORE_COLOR}
                        strokeWidth="12"
                        strokeLinecap="round"
                        strokeDasharray={circumference}
                        initial={{ strokeDashoffset: circumference }}
                        animate={{ strokeDashoffset: dashoffset }}
                        transition={{ duration: 1.2, ease: [0.22, 1, 0.36, 1] }}
                        transform="rotate(-90 90 90)"
                    />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                    {score === null || score === 0 ? (
                        <>
                            <p className="text-2xl font-semibold text-muted-foreground">—</p>
                            <p className="text-xs text-muted-foreground">No score</p>
                        </>
                    ) : (
                        <>
                            <p className="text-4xl font-bold tabular-nums">{score}</p>
                            <p className="text-xs text-muted-foreground">of 100</p>
                        </>
                    )}
                </div>
            </div>
            <p className="text-xs text-muted-foreground">Quality score</p>
        </div>
    );
}

/* ============================================================================
 * KPI strip (week / month / year views)
 * ========================================================================== */
function RangeKpiStrip({
    stats,
    sessionCount,
    rangeKey,
}: {
    stats: ReturnType<typeof buildStats>;
    sessionCount: number;
    rangeKey: RangeKey;
}) {
    const rangeLabel = rangeKey === 'week' ? 'week' : rangeKey === 'month' ? 'month' : 'year';
    return (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <KpiTile
                icon={<Clock className="h-4 w-4" />}
                label="Avg duration"
                value={fmtHours(stats.avgMin)}
                sub={`across ${sessionCount} ${sessionCount === 1 ? 'night' : 'nights'}`}
                tone="sleep"
            />
            <KpiTile
                icon={<Award className="h-4 w-4" />}
                label="Avg score"
                value={stats.avgScore > 0 ? `${stats.avgScore}/100` : '—'}
                sub={
                    stats.avgScore > 0
                        ? scoreLabel(stats.avgScore).label
                        : 'add scores'
                }
                tone="teal"
            />
            <KpiTile
                icon={<Target className="h-4 w-4" />}
                label="Goal hits"
                value={`${stats.hits}`}
                sub={`${GOAL_HOURS}h+ nights`}
                tone="emerald"
            />
            <KpiTile
                icon={<TrendingUp className="h-4 w-4" />}
                label="Best night"
                value={fmtHours(stats.bestMin)}
                sub={`this ${rangeLabel}`}
                tone="sleep"
            />
        </div>
    );
}

/* ============================================================================
 * Chart 1 — Bars (duration) + Line (score)
 * ========================================================================== */
function DurationScoreChart({
    dense,
    rangeKey,
}: {
    dense: ReturnType<typeof densifyByDate>;
    rangeKey: RangeKey;
}) {
    const today = todayISO();

    return (
        <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={dense} margin={{ top: 10, right: 12, bottom: 0, left: -8 }}>
                    <defs>
                        <linearGradient id="sleep-bar" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor={SLEEP_COLOR} stopOpacity={0.95} />
                            <stop offset="100%" stopColor={SLEEP_COLOR_DEEP} stopOpacity={0.55} />
                        </linearGradient>
                        <linearGradient id="sleep-bar-goal" x1="0" y1="0" x2="0" y2="1">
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
                        interval={rangeKey === 'year' ? 30 : rangeKey === 'month' ? 3 : 0}
                    />
                    {/* Left axis — hours */}
                    <YAxis
                        yAxisId="hours"
                        tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }}
                        axisLine={false}
                        tickLine={false}
                        width={32}
                        tickFormatter={(v: number) => `${v}h`}
                    />
                    {/* Right axis — score */}
                    <YAxis
                        yAxisId="score"
                        orientation="right"
                        tick={{ fontSize: 10, fill: SCORE_COLOR }}
                        axisLine={false}
                        tickLine={false}
                        width={28}
                        domain={[0, 100]}
                    />
                    <Tooltip
                        cursor={{ fill: SLEEP_TINT }}
                        content={({ active, payload }) => {
                            if (!active || !payload?.length) return null;
                            const p = payload[0]!.payload as {
                                date: string;
                                label: string;
                                hours: number;
                                score: number | null;
                            };
                            const items: Array<{
                                label: string;
                                value: string | number;
                                color: string;
                            }> = [
                                {
                                    label: 'Duration',
                                    value: p.hours > 0 ? `${p.hours}h` : '—',
                                    color: SLEEP_COLOR,
                                },
                            ];
                            if (p.score !== null) {
                                items.push({
                                    label: 'Score',
                                    value: `${p.score}/100`,
                                    color: SCORE_COLOR,
                                });
                            }
                            return (
                                <ChartTooltipContent
                                    label={p.date === today ? `Today · ${p.label}` : formatDate(p.date)}
                                    items={items}
                                />
                            );
                        }}
                    />
                    <ReferenceLine
                        y={GOAL_HOURS}
                        yAxisId="hours"
                        stroke="hsl(var(--muted-foreground))"
                        strokeDasharray="4 4"
                        strokeOpacity={0.6}
                        label={{
                            value: `${GOAL_HOURS}h goal`,
                            position: 'right',
                            fill: 'hsl(var(--muted-foreground))',
                            fontSize: 10,
                        }}
                    />
                    <Bar
                        yAxisId="hours"
                        dataKey="hours"
                        radius={[6, 6, 0, 0]}
                        maxBarSize={rangeKey === 'year' ? 4 : 28}
                    >
                        {dense.map((d) => {
                            const fill =
                                d.hours >= GOAL_HOURS
                                    ? 'url(#sleep-bar-goal)'
                                    : 'url(#sleep-bar)';
                            const stroke = d.date === today ? SLEEP_COLOR_DEEP : 'transparent';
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
                    <Line
                        yAxisId="score"
                        type="monotone"
                        dataKey="score"
                        stroke={SCORE_COLOR}
                        strokeWidth={2}
                        dot={{ r: 3, fill: SCORE_COLOR, strokeWidth: 0 }}
                        activeDot={{ r: 5 }}
                        connectNulls
                    />
                </ComposedChart>
            </ResponsiveContainer>
        </div>
    );
}

/* ============================================================================
 * Chart 2 — Bedtime / wake scatter
 *
 * Each session contributes two points: bedtime (indigo) and wake time (amber).
 * The Y axis represents "clock hour" (0–30 to cover going-to-bed-after-midnight).
 * ========================================================================== */
function BedtimeScatter({ sessions }: { sessions: SleepSession[] }) {
    const bed = sessions.map((s) => ({
        x: new Date(s.start_at).getTime(),
        // Bedtimes after midnight (e.g. 1 AM) get +24 so they land above
        // the "midnight" line in the chart instead of getting buried near 0.
        y: (() => {
            const h = localHourDecimal(s.start_at);
            return h < 12 ? h + 24 : h;
        })(),
        date: s.date,
        time: new Date(s.start_at),
    }));
    const wake = sessions.map((s) => ({
        x: new Date(s.end_at).getTime(),
        y: localHourDecimal(s.end_at),
        date: s.date,
        time: new Date(s.end_at),
    }));

    const yTicks = [4, 8, 12, 16, 20, 24, 28];
    const fmtClock = (h: number) => {
        const norm = ((h % 24) + 24) % 24;
        const hour = Math.floor(norm);
        const ampm = hour >= 12 ? 'pm' : 'am';
        const display = hour === 0 ? 12 : hour > 12 ? hour - 12 : hour;
        return `${display}${ampm}`;
    };

    return (
        <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
                <ScatterChart margin={{ top: 8, right: 16, bottom: 0, left: -8 }}>
                    <CartesianGrid stroke="hsl(var(--border))" strokeDasharray="3 3" />
                    <XAxis
                        dataKey="x"
                        type="number"
                        domain={['dataMin', 'dataMax']}
                        tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }}
                        axisLine={false}
                        tickLine={false}
                        tickFormatter={(v: number) =>
                            new Date(v).toLocaleDateString(undefined, {
                                month: 'short',
                                day: 'numeric',
                            })
                        }
                    />
                    <YAxis
                        dataKey="y"
                        type="number"
                        domain={[2, 30]}
                        ticks={yTicks}
                        tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }}
                        axisLine={false}
                        tickLine={false}
                        width={36}
                        tickFormatter={(v: number) => fmtClock(v)}
                    />
                    <ZAxis range={[60, 60]} />
                    <Tooltip
                        cursor={{ stroke: 'hsl(var(--border))', strokeDasharray: '3 3' }}
                        content={({ active, payload }) => {
                            if (!active || !payload?.length) return null;
                            const p = payload[0]!.payload as {
                                date: string;
                                time: Date;
                            };
                            const seriesName = payload[0]!.name as string;
                            return (
                                <ChartTooltipContent
                                    label={formatDate(p.date)}
                                    items={[
                                        {
                                            label: seriesName,
                                            value: p.time.toLocaleTimeString(undefined, {
                                                hour: 'numeric',
                                                minute: '2-digit',
                                            }),
                                            color:
                                                seriesName === 'Bedtime'
                                                    ? SLEEP_COLOR
                                                    : 'hsl(38 92% 55%)',
                                        },
                                    ]}
                                />
                            );
                        }}
                    />
                    <Scatter name="Bedtime" data={bed} fill={SLEEP_COLOR} />
                    <Scatter name="Wake" data={wake} fill="hsl(38 92% 55%)" />
                </ScatterChart>
            </ResponsiveContainer>
        </div>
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
                                layoutId="sleep-range-pill"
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
    tone: 'sleep' | 'teal' | 'emerald';
}) {
    const styles: Record<typeof tone, React.CSSProperties> = {
        sleep: { backgroundColor: SLEEP_TINT, color: SLEEP_COLOR_DEEP },
        teal: { backgroundColor: 'hsla(174, 72%, 56%, 0.1)', color: 'hsl(174, 72%, 36%)' },
        emerald: {
            backgroundColor: 'hsla(142, 71%, 45%, 0.1)',
            color: 'hsl(142, 71%, 35%)',
        },
    };
    return (
        <div className="space-y-1.5 rounded-xl border border-border/60 bg-card p-3">
            <span
                className="inline-flex h-7 w-7 items-center justify-center rounded-lg"
                style={styles[tone]}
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

function ChartLegend() {
    return (
        <div className="hidden items-center gap-3 text-[10px] text-muted-foreground sm:flex">
            <span className="inline-flex items-center gap-1.5">
                <span
                    className="inline-block h-2.5 w-2.5 rounded-sm"
                    style={{ backgroundColor: SLEEP_COLOR }}
                />
                Duration
            </span>
            <span className="inline-flex items-center gap-1.5">
                <span
                    className="inline-block h-2.5 w-2.5 rounded-sm"
                    style={{ backgroundColor: SCORE_COLOR }}
                />
                Score
            </span>
            <span className="inline-flex items-center gap-1.5">
                <Sparkles className="h-3 w-3" />
                {GOAL_HOURS}h goal
            </span>
        </div>
    );
}

/** Translate a sleep score into a short qualitative label. */
function scoreLabel(score: number) {
    if (score >= 85) return { label: 'Excellent' };
    if (score >= 70) return { label: 'Good' };
    if (score >= 50) return { label: 'Fair' };
    return { label: 'Poor' };
}
