import { Link, useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowLeft, Clock, Flame, HeartPulse, MapPin, TrendingUp } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { ActivityTypeBadge } from '@/components/activities/ActivityTypeBadge';
import { ActivityMap } from '@/components/activities/ActivityMap';
import { ActivitySampleChart } from '@/components/activities/ActivitySampleChart';
import { useActivityDetail } from '@/hooks/useActivityDetail';
import { ROUTES } from '@/lib/routes';
import { formatDistance, formatDuration } from '@/lib/utils';
import { getActivityMeta } from '@/lib/constants/activity-types';

export default function ActivityDetailPage() {
    const { id } = useParams<{ id: string }>();
    const { data: activity, isLoading, error } = useActivityDetail(id);

    if (isLoading) return <DetailSkeleton />;

    if (error || !activity) {
        return (
            <div className="space-y-4">
                <Button asChild variant="ghost" size="sm">
                    <Link to={ROUTES.activities}>
                        <ArrowLeft className="h-4 w-4" />
                        Back to activities
                    </Link>
                </Button>
                <Card className="grid place-items-center p-12 text-center">
                    <p className="text-sm text-muted-foreground">
                        Activity not found or you don't have access to it.
                    </p>
                </Card>
            </div>
        );
    }

    const meta = getActivityMeta(activity.type);
    const date = new Date(activity.started_at);
    const dateLabel = date.toLocaleString(undefined, {
        weekday: 'long',
        month: 'long',
        day: 'numeric',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
    });

    const stats: Array<{ label: string; value: string; Icon: typeof Clock }> = [];
    if (activity.duration_s) {
        stats.push({
            label: 'Duration',
            value: formatDuration(activity.duration_s),
            Icon: Clock,
        });
    }
    if (activity.distance_m) {
        stats.push({
            label: 'Distance',
            value: formatDistance(activity.distance_m),
            Icon: MapPin,
        });
    }
    if (activity.calories) {
        stats.push({
            label: 'Calories',
            value: `${Math.round(activity.calories)} kcal`,
            Icon: Flame,
        });
    }
    const avgHr = activity.avg_hr ?? activity.summary.avg_hr;
    if (avgHr) {
        stats.push({
            label: 'Avg HR',
            value: `${avgHr} bpm`,
            Icon: HeartPulse,
        });
    }
    if (activity.distance_m && activity.duration_s) {
        const paceMin = (activity.duration_s / 60) / (activity.distance_m / 1000);
        const m = Math.floor(paceMin);
        const s = Math.round((paceMin - m) * 60);
        stats.push({
            label: 'Avg pace',
            value: `${m}:${String(s).padStart(2, '0')} /km`,
            Icon: TrendingUp,
        });
    }

    const routePoints = activity.samples.map((s) => ({ lat: s.lat, lng: s.lng }));

    return (
        <div className="space-y-6">
            <motion.div
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3 }}
                className="space-y-3"
            >
                <Button asChild variant="ghost" size="sm" className="-ml-2">
                    <Link to={ROUTES.activities}>
                        <ArrowLeft className="h-4 w-4" />
                        Back to activities
                    </Link>
                </Button>
                <div className="flex flex-wrap items-center gap-3">
                    <ActivityTypeBadge type={activity.type} />
                    <div>
                        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
                            {meta.label} session
                        </h1>
                        <p className="text-sm text-muted-foreground">{dateLabel}</p>
                    </div>
                </div>
            </motion.div>

            {/* KPI tiles */}
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
                {stats.map(({ label, value, Icon }) => (
                    <Card key={label}>
                        <CardContent className="space-y-1 p-4">
                            <p className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-wider text-muted-foreground">
                                <Icon className="h-3 w-3" />
                                {label}
                            </p>
                            <p className="text-xl font-bold">{value}</p>
                        </CardContent>
                    </Card>
                ))}
            </div>

            {/* Route map */}
            <Card>
                <CardHeader>
                    <CardTitle className="text-base">Route</CardTitle>
                </CardHeader>
                <CardContent className="p-4 pt-0">
                    <ActivityMap
                        points={routePoints}
                        activityType={activity.type}
                        height="400px"
                    />
                </CardContent>
            </Card>

            {/* Sample charts */}
            <div className="grid gap-4 lg:grid-cols-2">
                <Card>
                    <CardHeader>
                        <CardTitle className="text-base">Heart rate</CardTitle>
                    </CardHeader>
                    <CardContent className="p-4 pt-0">
                        <ActivitySampleChart
                            samples={activity.samples}
                            metric="hr"
                            color="hsl(var(--brand-red))"
                        />
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader>
                        <CardTitle className="text-base">Pace</CardTitle>
                    </CardHeader>
                    <CardContent className="p-4 pt-0">
                        <ActivitySampleChart
                            samples={activity.samples}
                            metric="pace"
                            color={meta.accent}
                        />
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}

function DetailSkeleton() {
    return (
        <div className="space-y-6">
            <Skeleton className="h-9 w-32" />
            <Skeleton className="h-20 w-full" />
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
                {Array.from({ length: 5 }).map((_, i) => (
                    <Skeleton key={i} className="h-20 w-full" />
                ))}
            </div>
            <Skeleton className="h-[400px] w-full" />
            <div className="grid gap-4 lg:grid-cols-2">
                <Skeleton className="h-[220px] w-full" />
                <Skeleton className="h-[220px] w-full" />
            </div>
        </div>
    );
}
