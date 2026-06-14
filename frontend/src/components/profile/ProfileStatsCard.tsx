import { Award, Calendar, Flame, Users } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { AnimatedNumber } from '@/components/motion/AnimatedNumber';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';

interface StatsItem {
    label: string;
    value: number | null;
    Icon: typeof Award;
    tone: string;
    suffix?: string;
}

export function ProfileStatsCard({
    workouts,
    friends,
    achievements,
    streakDays,
    loading,
}: {
    workouts: number | null;
    friends: number | null;
    achievements: number | null;
    streakDays: number | null;
    loading?: boolean;
}) {
    const items: StatsItem[] = [
        { label: 'Workouts', value: workouts, Icon: Calendar, tone: 'text-primary' },
        { label: 'Friends', value: friends, Icon: Users, tone: 'text-brand-lavender' },
        { label: 'Badges', value: achievements, Icon: Award, tone: 'text-brand-coral' },
        { label: 'Streak', value: streakDays, Icon: Flame, tone: 'text-success', suffix: 'd' },
    ];

    return (
        <Card>
            <CardContent className="grid grid-cols-2 gap-4 p-6 sm:grid-cols-4">
                {items.map(({ label, value, Icon, tone, suffix }) => (
                    <div key={label} className="space-y-2">
                        <div className="flex items-center gap-2">
                            <Icon className={cn('h-4 w-4', tone)} />
                            <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                                {label}
                            </p>
                        </div>
                        {loading || value === null ? (
                            <Skeleton className="h-8 w-16" />
                        ) : (
                            <p className={cn('text-3xl font-bold tracking-tight', tone)}>
                                <AnimatedNumber value={value} />
                                {suffix && (
                                    <span className="ml-1 text-base font-medium text-muted-foreground">
                                        {suffix}
                                    </span>
                                )}
                            </p>
                        )}
                    </div>
                ))}
            </CardContent>
        </Card>
    );
}
