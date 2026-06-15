import { Link } from 'react-router-dom';
import { ChevronRight, Clock, Flame, HeartPulse, MapPin } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { ActivityTypeBadge } from './ActivityTypeBadge';
import { ROUTES } from '@/lib/routes';
import { formatDistance, formatDuration } from '@/lib/utils';
import type { Activity } from '@/types/health.types';

interface ActivityRowProps {
    activity: Activity;
}

/**
 * Single row in the Activities list. Tappable card with key stats inline.
 * Falls back gracefully when distance/HR/calories are missing (e.g. for a
 * strength workout that has no GPS data).
 */
export function ActivityRow({ activity }: ActivityRowProps) {
    const date = new Date(activity.started_at);
    const dateLabel = date.toLocaleDateString(undefined, {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
    });
    const timeLabel = date.toLocaleTimeString(undefined, {
        hour: '2-digit',
        minute: '2-digit',
    });

    return (
        <Card className="group transition-shadow hover:shadow-elevated">
            <Link
                to={ROUTES.activityDetail(activity.id)}
                className="flex items-center gap-4 p-4"
            >
                <ActivityTypeBadge type={activity.type} size="md" />

                <div className="min-w-0 flex-1">
                    <div className="flex items-baseline justify-between gap-2">
                        <p className="truncate text-sm font-semibold">{dateLabel}</p>
                        <p className="shrink-0 text-xs text-muted-foreground">{timeLabel}</p>
                    </div>

                    <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-muted-foreground">
                        {activity.duration_s ? (
                            <span className="inline-flex items-center gap-1">
                                <Clock className="h-3 w-3" />
                                {formatDuration(activity.duration_s)}
                            </span>
                        ) : null}
                        {activity.distance_m ? (
                            <span className="inline-flex items-center gap-1">
                                <MapPin className="h-3 w-3" />
                                {formatDistance(activity.distance_m)}
                            </span>
                        ) : null}
                        {activity.calories ? (
                            <span className="inline-flex items-center gap-1">
                                <Flame className="h-3 w-3" />
                                {Math.round(activity.calories)} kcal
                            </span>
                        ) : null}
                        {activity.avg_hr ? (
                            <span className="inline-flex items-center gap-1">
                                <HeartPulse className="h-3 w-3" />
                                {activity.avg_hr} bpm
                            </span>
                        ) : null}
                    </div>
                </div>

                <ChevronRight className="h-4 w-4 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
            </Link>
        </Card>
    );
}
