import { Link } from 'react-router-dom';
import { ChevronRight, MessageSquareWarning, UserCheck, UserPlus, Users } from 'lucide-react';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { useTrainerSummary } from '@/hooks/useTrainerSummary';
import { ROUTES } from '@/lib/routes';
import { getInitials } from '@/lib/utils';
import { cn } from '@/lib/utils';

export function TrainerSummaryBlock() {
    const { data, isLoading } = useTrainerSummary();

    return (
        <Card className="border-primary/30 bg-gradient-to-br from-background to-primary/5">
            <CardHeader className="flex flex-row items-start justify-between space-y-0 pb-3">
                <div>
                    <CardTitle className="flex items-center gap-2 text-base">
                        <Users className="h-4 w-4 text-primary" />
                        Your clients
                    </CardTitle>
                    <p className="mt-1 text-xs text-muted-foreground">
                        Trainer dashboard at a glance.
                    </p>
                </div>
                <Link
                    to={ROUTES.trainerDashboard}
                    className="text-xs font-semibold text-primary hover:underline"
                >
                    Full view
                </Link>
            </CardHeader>
            <CardContent className="space-y-4">
                {/* Stats row */}
                <div className="grid grid-cols-3 gap-3">
                    <Stat
                        label="Active"
                        value={data?.active_clients}
                        loading={isLoading}
                        Icon={Users}
                        tone="text-primary"
                    />
                    <Stat
                        label="Pending"
                        value={data?.pending_requests}
                        loading={isLoading}
                        Icon={UserPlus}
                        tone="text-amber-500"
                    />
                    <Stat
                        label="Need feedback"
                        value={data?.awaiting_feedback}
                        loading={isLoading}
                        Icon={MessageSquareWarning}
                        tone="text-destructive"
                    />
                </div>

                {/* Recent clients */}
                <div className="space-y-2">
                    <p className="text-[11px] font-semibold uppercase tracking-widest text-muted-foreground">
                        Recently active
                    </p>
                    {isLoading ? (
                        <div className="space-y-2">
                            {Array.from({ length: 3 }).map((_, i) => (
                                <Skeleton key={i} className="h-12 w-full" />
                            ))}
                        </div>
                    ) : data && data.recent_clients.length > 0 ? (
                        <ul className="space-y-1.5">
                            {data.recent_clients.map((c) => (
                                <li key={c.id}>
                                    <Link
                                        to={ROUTES.trainerClientDetail(c.id)}
                                        className="flex items-center gap-3 rounded-lg p-2 transition-colors hover:bg-muted/40"
                                    >
                                        <Avatar className="h-8 w-8">
                                            <AvatarFallback className="bg-primary/15 text-xs text-primary">
                                                {getInitials(c.name)}
                                            </AvatarFallback>
                                        </Avatar>
                                        <div className="min-w-0 flex-1">
                                            <p className="truncate text-sm font-medium">{c.name}</p>
                                            <p className="text-[11px] text-muted-foreground">
                                                {c.last_activity_at
                                                    ? `Active ${new Date(c.last_activity_at).toLocaleDateString()}`
                                                    : 'No activity yet'}
                                            </p>
                                        </div>
                                        <ChevronRight className="h-4 w-4 text-muted-foreground" />
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    ) : (
                        <p className="text-xs text-muted-foreground">No clients yet.</p>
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
                <Skeleton className="mt-1 h-7 w-12" />
            ) : (
                <p className={cn('mt-1 text-2xl font-bold tracking-tight', tone)}>
                    {value ?? 0}
                </p>
            )}
        </div>
    );
}

// Avoid TS warning about UserCheck being unused (reserved for v2 status pills).
void UserCheck;
