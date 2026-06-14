import { Link } from 'react-router-dom';
import {
    Activity as ActivityIcon,
    Bike,
    Dumbbell,
    Footprints,
    type LucideIcon,
    Mountain,
    type LucideProps,
    Waves,
} from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { ROUTES } from '@/lib/routes';
import { cn, formatDistance, formatDuration, formatNumber } from '@/lib/utils';
import type { Activity } from '@/types/health.types';

const ICONS: Record<string, LucideIcon> = {
    RUNNING: Footprints,
    WALKING: Footprints,
    CYCLING: Bike,
    SWIMMING: Waves,
    STRENGTH: Dumbbell,
    HIKING: Mountain,
};

function ActivityIconFor({ type, ...props }: { type: string } & LucideProps) {
    const Icon = ICONS[type] ?? ActivityIcon;
    return <Icon {...props} />;
}

function relativeTime(iso: string) {
    const ms = Date.now() - new Date(iso).getTime();
    const mins = Math.floor(ms / 60_000);
    if (mins < 1) return 'just now';
    if (mins < 60) return `${mins}m ago`;
    const hours = Math.floor(mins / 60);
    if (hours < 24) return `${hours}h ago`;
    const days = Math.floor(hours / 24);
    if (days < 7) return `${days}d ago`;
    return new Date(iso).toLocaleDateString();
}

export function RecentActivitiesList({
    activities,
    loading,
}: {
    activities: Activity[] | undefined;
    loading?: boolean;
}) {
    if (loading) {
        return (
            <div className="space-y-3">
                {Array.from({ length: 3 }).map((_, i) => (
                    <Skeleton key={i} className="h-16 w-full" />
                ))}
            </div>
        );
    }

    if (!activities || activities.length === 0) {
        return (
            <div className="grid place-items-center rounded-lg border border-dashed border-border bg-muted/30 px-4 py-10 text-center">
                <p className="text-sm font-medium">No activities yet</p>
                <p className="mt-1 text-xs text-muted-foreground">
                    Tap <span className="font-semibold text-primary">Start workout</span> above to log your first one.
                </p>
            </div>
        );
    }

    return (
        <ul className="space-y-2">
            {activities.map((a) => (
                <li key={a.id}>
                    <Link
                        to={ROUTES.activityDetail(a.id)}
                        className={cn(
                            'group flex items-center gap-4 rounded-lg border border-border/60 bg-card p-3 transition-colors',
                            'hover:border-primary/40 hover:bg-muted/40',
                        )}
                    >
                        <div className="grid h-10 w-10 place-items-center rounded-xl bg-primary/10 text-primary">
                            <ActivityIconFor type={a.type} className="h-5 w-5" />
                        </div>
                        <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-semibold capitalize">
                                {a.type.replace('_', ' ').toLowerCase()}
                            </p>
                            <p className="text-xs text-muted-foreground">
                                {relativeTime(a.started_at)}
                            </p>
                        </div>
                        <div className="flex items-center gap-4 text-right text-xs">
                            {typeof a.duration_s === 'number' && (
                                <div>
                                    <p className="font-semibold">{formatDuration(a.duration_s)}</p>
                                    <p className="text-[10px] uppercase tracking-wider text-muted-foreground">Time</p>
                                </div>
                            )}
                            {typeof a.distance_m === 'number' && a.distance_m > 0 && (
                                <div>
                                    <p className="font-semibold">{formatDistance(a.distance_m)}</p>
                                    <p className="text-[10px] uppercase tracking-wider text-muted-foreground">Dist</p>
                                </div>
                            )}
                            {typeof a.calories === 'number' && a.calories > 0 && (
                                <div className="hidden sm:block">
                                    <p className="font-semibold">{formatNumber(a.calories)}</p>
                                    <p className="text-[10px] uppercase tracking-wider text-muted-foreground">Cal</p>
                                </div>
                            )}
                        </div>
                    </Link>
                </li>
            ))}
        </ul>
    );
}
