import { Link } from 'react-router-dom';
import { Activity, ChevronRight, ScrollText, ShieldCheck, UserPlus, Users } from 'lucide-react';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { useAdminSummary } from '@/hooks/useAdminSummary';
import { ROUTES } from '@/lib/routes';
import { formatNumber, getInitials, cn } from '@/lib/utils';

export function AdminSummaryBlock() {
    const { data, isLoading } = useAdminSummary();

    return (
        <Card className="border-brand-lavender/40 bg-gradient-to-br from-background to-brand-lavender/5">
            <CardHeader className="flex flex-row items-start justify-between space-y-0 pb-3">
                <div>
                    <CardTitle className="flex items-center gap-2 text-base">
                        <ShieldCheck className="h-4 w-4 text-brand-lavender" />
                        Platform pulse
                    </CardTitle>
                    <p className="mt-1 text-xs text-muted-foreground">
                        Live snapshot of Pulse-wide activity.
                    </p>
                </div>
                <Link
                    to={ROUTES.adminDashboard}
                    className="text-xs font-semibold text-brand-lavender hover:underline"
                >
                    Full view
                </Link>
            </CardHeader>
            <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                    <Stat
                        label="Total users"
                        value={data?.total_users}
                        loading={isLoading}
                        Icon={Users}
                        tone="text-brand-lavender"
                    />
                    <Stat
                        label="Active 7d"
                        value={data?.active_users_7d}
                        loading={isLoading}
                        Icon={Activity}
                        tone="text-success"
                    />
                    <Stat
                        label="Activities"
                        value={data?.total_activities}
                        loading={isLoading}
                        Icon={Activity}
                        tone="text-primary"
                    />
                    <Stat
                        label="Audit 24h"
                        value={data?.audit_event_count_24h}
                        loading={isLoading}
                        Icon={ScrollText}
                        tone="text-amber-500"
                    />
                </div>

                <div className="space-y-2">
                    <div className="flex items-center justify-between">
                        <p className="text-[11px] font-semibold uppercase tracking-widest text-muted-foreground">
                            Recent signups
                        </p>
                        <UserPlus className="h-3 w-3 text-muted-foreground" />
                    </div>
                    {isLoading ? (
                        <div className="space-y-2">
                            {Array.from({ length: 3 }).map((_, i) => (
                                <Skeleton key={i} className="h-10 w-full" />
                            ))}
                        </div>
                    ) : data && data.recent_signups.length > 0 ? (
                        <ul className="space-y-1.5">
                            {data.recent_signups.map((u) => (
                                <li key={u.id}>
                                    <div className="flex items-center gap-3 rounded-lg p-2 transition-colors hover:bg-muted/40">
                                        <Avatar className="h-8 w-8">
                                            <AvatarFallback className="bg-brand-lavender/15 text-xs text-brand-lavender">
                                                {getInitials(u.name)}
                                            </AvatarFallback>
                                        </Avatar>
                                        <div className="min-w-0 flex-1">
                                            <p className="truncate text-sm font-medium">{u.name}</p>
                                            <p className="text-[11px] text-muted-foreground">
                                                Joined {new Date(u.created_at).toLocaleDateString()}
                                            </p>
                                        </div>
                                        <ChevronRight className="h-4 w-4 text-muted-foreground" />
                                    </div>
                                </li>
                            ))}
                        </ul>
                    ) : (
                        <p className="text-xs text-muted-foreground">No signups in the window.</p>
                    )}
                </div>
            </CardContent>
        </Card>
    );
}

function Stat({
    label,
    value,
    loading,
    Icon,
    tone,
}: {
    label: string;
    value: number | undefined;
    loading?: boolean;
    Icon: typeof Users;
    tone: string;
}) {
    return (
        <div className="rounded-lg border border-border/60 bg-card p-3">
            <div className="flex items-center gap-1.5">
                <Icon className={cn('h-3.5 w-3.5', tone)} />
                <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                    {label}
                </p>
            </div>
            {loading ? (
                <Skeleton className="mt-1 h-7 w-16" />
            ) : (
                <p className={cn('mt-1 text-2xl font-bold tracking-tight', tone)}>
                    {formatNumber(value ?? 0)}
                </p>
            )}
        </div>
    );
}
