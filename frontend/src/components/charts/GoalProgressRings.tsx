import { Link } from 'react-router-dom';
import { ChartEmpty } from './chart-utils';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { ROUTES } from '@/lib/routes';
import { cn, formatNumber } from '@/lib/utils';
import type { GoalProgress, GoalMetric } from '@/types/health.types';

const METRIC_LABELS: Record<GoalMetric, string> = {
    STEPS: 'Steps',
    DISTANCE: 'Distance',
    CALORIES: 'Calories',
    ACTIVE_MIN: 'Active min',
    WORKOUTS: 'Workouts',
};

const METRIC_UNITS: Record<GoalMetric, string> = {
    STEPS: '',
    DISTANCE: 'm',
    CALORIES: 'kcal',
    ACTIVE_MIN: 'min',
    WORKOUTS: '',
};

const RING_COLORS = [
    'hsl(var(--primary))',
    'hsl(var(--brand-coral))',
    'hsl(var(--brand-lavender))',
    'hsl(var(--success))',
];

function Ring({
    progress,
    color,
    size = 96,
    stroke = 8,
}: {
    progress: number;
    color: string;
    size?: number;
    stroke?: number;
}) {
    const radius = (size - stroke) / 2;
    const circumference = 2 * Math.PI * radius;
    const clamped = Math.max(0, Math.min(100, progress));
    const offset = circumference - (clamped / 100) * circumference;
    return (
        <svg width={size} height={size} className="-rotate-90">
            <circle
                cx={size / 2}
                cy={size / 2}
                r={radius}
                stroke="hsl(var(--muted))"
                strokeWidth={stroke}
                fill="none"
            />
            <circle
                cx={size / 2}
                cy={size / 2}
                r={radius}
                stroke={color}
                strokeWidth={stroke}
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={offset}
                fill="none"
                style={{ transition: 'stroke-dashoffset 0.7s cubic-bezier(0.22, 1, 0.36, 1)' }}
            />
        </svg>
    );
}

export function GoalProgressRings({
    goals,
    loading,
}: {
    goals: GoalProgress[] | undefined;
    loading?: boolean;
}) {
    if (loading) return <Skeleton className="h-40 w-full" />;
    if (!goals || goals.length === 0) {
        return (
            <div className="space-y-4">
                <ChartEmpty
                    title="No active goals"
                    hint="Set a goal to track your progress visually."
                />
                <div className="flex justify-center">
                    <Button asChild size="sm" variant="outline">
                        <Link to={ROUTES.goals}>Create a goal</Link>
                    </Button>
                </div>
            </div>
        );
    }

    const active = goals.filter((g) => g.is_active).slice(0, 4);
    const list = active.length > 0 ? active : goals.slice(0, 4);

    return (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            {list.map((g, i) => {
                const color = RING_COLORS[i % RING_COLORS.length]!;
                const pct = Math.round(g.progress_pct ?? 0);
                const unit = METRIC_UNITS[g.metric];
                return (
                    <div key={g.id} className="flex flex-col items-center gap-2 text-center">
                        <div className="relative">
                            <Ring progress={pct} color={color} />
                            <div className="absolute inset-0 grid place-items-center">
                                <p className={cn('text-xl font-bold')} style={{ color }}>
                                    {pct}%
                                </p>
                            </div>
                        </div>
                        <div>
                            <p className="text-xs font-semibold">{METRIC_LABELS[g.metric]}</p>
                            <p className="text-[11px] text-muted-foreground">
                                {formatNumber(g.current_value)} / {formatNumber(g.target_value)}{' '}
                                {unit}
                            </p>
                        </div>
                    </div>
                );
            })}
        </div>
    );
}
