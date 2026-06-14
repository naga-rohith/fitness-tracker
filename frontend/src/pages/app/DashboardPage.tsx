import { Suspense, lazy } from 'react';
import { Droplet, Flame, Footprints, Moon } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { FadeIn } from '@/components/motion/FadeIn';
import { StaggerList } from '@/components/motion/StaggerList';
import { DashboardHero } from '@/components/dashboard/DashboardHero';
import { MetricCard } from '@/components/dashboard/MetricCard';
import { SectionHeader } from '@/components/dashboard/SectionHeader';
import { RecentActivitiesList } from '@/components/dashboard/RecentActivitiesList';
import { QuickActionFab } from '@/components/dashboard/QuickActionFab';
import { StepsLineChart } from '@/components/charts/StepsLineChart';
import { CaloriesBarChart } from '@/components/charts/CaloriesBarChart';
import { ActivityTypeDonut } from '@/components/charts/ActivityTypeDonut';
import { HrZonesStrip } from '@/components/charts/HrZonesStrip';
import { GoalProgressRings } from '@/components/charts/GoalProgressRings';
import { SleepAreaChart } from '@/components/charts/SleepAreaChart';
import { useHealthDashboard } from '@/hooks/useHealthDashboard';
import { useHealthTrends } from '@/hooks/useHealthTrends';
import { useHrZones } from '@/hooks/useHrZones';
import { useGoals } from '@/hooks/useGoals';
import { useRecentActivities } from '@/hooks/useRecentActivities';
import { useAuthStore } from '@/stores/authStore';
import { canSeeAdmin, canSeeTrainer } from '@/lib/permissions';
import { ROUTES } from '@/lib/routes';

// Role-aware blocks are lazy so non-staff users don't pay the cost.
const TrainerSummaryBlock = lazy(() =>
    import('@/components/dashboard/TrainerSummaryBlock').then((m) => ({
        default: m.TrainerSummaryBlock,
    })),
);
const AdminSummaryBlock = lazy(() =>
    import('@/components/dashboard/AdminSummaryBlock').then((m) => ({
        default: m.AdminSummaryBlock,
    })),
);

export default function DashboardPage() {
    const user = useAuthStore((s) => s.user);

    const { data: dashboard, isLoading: loadingDashboard } = useHealthDashboard();
    const { data: trends, isLoading: loadingTrends } = useHealthTrends('week');
    const { data: hrZones, isLoading: loadingHr } = useHrZones();
    const { data: goals, isLoading: loadingGoals } = useGoals();
    const { data: activitiesPage, isLoading: loadingActivities } = useRecentActivities(1, 5);

    const showTrainer = canSeeTrainer(user?.role);
    const showAdmin = canSeeAdmin(user?.role);

    // Derive week-over-week % deltas from trends. We compare the most recent
    // half of the period against the older half — gives a feel for momentum
    // without needing a separate "last-week" endpoint.
    const stepDelta = computeDelta(trends?.dataPoints?.map((d) => d.steps ?? 0));
    const calDelta = computeDelta(trends?.dataPoints?.map((d) => d.calories_burned ?? 0));

    return (
        <div className="space-y-8 pb-24 sm:pb-0">
            {/* Hero */}
            <FadeIn>
                <DashboardHero />
            </FadeIn>

            {/* KPI tiles */}
            <StaggerList className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
                <MetricCard
                    label="Steps today"
                    value={dashboard?.steps ?? null}
                    Icon={Footprints}
                    tone="primary"
                    deltaPct={stepDelta}
                    loading={loadingDashboard}
                />
                <MetricCard
                    label="Calories"
                    value={dashboard?.calories_burned ?? null}
                    unit="kcal"
                    Icon={Flame}
                    tone="coral"
                    deltaPct={calDelta}
                    loading={loadingDashboard}
                />
                <MetricCard
                    label="Water"
                    value={dashboard?.water_ml ?? null}
                    unit="ml"
                    Icon={Droplet}
                    tone="mint"
                    loading={loadingDashboard}
                />
                <MetricCard
                    label="Sleep"
                    value={dashboard?.sleep?.total_min ?? null}
                    unit="min"
                    Icon={Moon}
                    tone="lavender"
                    loading={loadingDashboard}
                />
            </StaggerList>

            {/* Goals + Charts top row */}
            <div className="grid gap-4 lg:grid-cols-3">
                <FadeIn className="lg:col-span-2">
                    <Card>
                        <CardContent className="space-y-4 p-5">
                            <SectionHeader
                                title="Steps this week"
                                description="Daily steps across the last 7 days."
                            />
                            <StepsLineChart data={trends?.dataPoints} loading={loadingTrends} />
                        </CardContent>
                    </Card>
                </FadeIn>
                <FadeIn>
                    <Card>
                        <CardContent className="space-y-4 p-5">
                            <SectionHeader
                                title="Goals"
                                description="Your daily targets."
                                actionLabel="Manage"
                                actionTo={ROUTES.goals}
                            />
                            <GoalProgressRings goals={goals} loading={loadingGoals} />
                        </CardContent>
                    </Card>
                </FadeIn>
            </div>

            {/* Calories + HR Zones row */}
            <div className="grid gap-4 lg:grid-cols-2">
                <FadeIn>
                    <Card>
                        <CardContent className="space-y-4 p-5">
                            <SectionHeader
                                title="Calories burned"
                                description="Active vs. resting energy this week."
                            />
                            <CaloriesBarChart data={trends?.dataPoints} loading={loadingTrends} />
                        </CardContent>
                    </Card>
                </FadeIn>
                <FadeIn>
                    <Card>
                        <CardContent className="space-y-4 p-5">
                            <SectionHeader
                                title="Heart-rate zones"
                                description="Based on your resting + max HR."
                                actionLabel="Adjust"
                                actionTo={ROUTES.profile}
                            />
                            <HrZonesStrip data={hrZones} loading={loadingHr} />
                        </CardContent>
                    </Card>
                </FadeIn>
            </div>

            {/* Activity types + Sleep row */}
            <div className="grid gap-4 lg:grid-cols-2">
                <FadeIn>
                    <Card>
                        <CardContent className="space-y-4 p-5">
                            <SectionHeader
                                title="Workout mix"
                                description="Where your time is going."
                            />
                            <ActivityTypeDonut
                                activities={activitiesPage?.activities}
                                loading={loadingActivities}
                            />
                        </CardContent>
                    </Card>
                </FadeIn>
                <FadeIn>
                    <Card>
                        <CardContent className="space-y-4 p-5">
                            <SectionHeader
                                title="Sleep"
                                description="Hours per night this week."
                            />
                            <SleepAreaChart data={trends?.dataPoints} loading={loadingTrends} />
                        </CardContent>
                    </Card>
                </FadeIn>
            </div>

            {/* Role-aware section */}
            {(showTrainer || showAdmin) && (
                <FadeIn>
                    <Suspense fallback={<Skeleton className="h-72 w-full" />}>
                        {showAdmin ? <AdminSummaryBlock /> : <TrainerSummaryBlock />}
                    </Suspense>
                </FadeIn>
            )}

            {/* Recent activities */}
            <FadeIn>
                <Card>
                    <CardContent className="space-y-4 p-5">
                        <SectionHeader
                            title="Recent activities"
                            description="Your last 5 workouts."
                            actionLabel="View all"
                            actionTo={ROUTES.activities}
                        />
                        <RecentActivitiesList
                            activities={activitiesPage?.activities}
                            loading={loadingActivities}
                        />
                    </CardContent>
                </Card>
            </FadeIn>

            <QuickActionFab />
        </div>
    );
}

/**
 * Compare the most recent half of the series to the older half.
 * Returns a percent change, or null if not enough data.
 */
function computeDelta(values: number[] | undefined): number | null {
    if (!values || values.length < 4) return null;
    const mid = Math.floor(values.length / 2);
    const older = values.slice(0, mid);
    const recent = values.slice(mid);
    const avg = (xs: number[]) => xs.reduce((s, x) => s + x, 0) / xs.length;
    const olderAvg = avg(older);
    if (!olderAvg) return null;
    return ((avg(recent) - olderAvg) / olderAvg) * 100;
}
