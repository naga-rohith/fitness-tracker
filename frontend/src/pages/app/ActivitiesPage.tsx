import { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ChevronLeft, ChevronRight, Download, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { ActivityFilters } from '@/components/activities/ActivityFilters';
import { ActivityRow } from '@/components/activities/ActivityRow';
import { useActivities } from '@/hooks/useActivities';
import { ROUTES } from '@/lib/routes';
import { exportActivitiesToExcel } from '@/lib/utils/excelExport';
import type { ActivityListFilters } from '@/types/activity.types';

export default function ActivitiesPage() {
    const [filters, setFilters] = useState<ActivityListFilters>({ page: 1, limit: 20 });
    const { data, isLoading, isFetching } = useActivities(filters);

    const activities = data?.activities ?? [];
    const pagination = data?.pagination;

    const goPage = (page: number) => setFilters((f) => ({ ...f, page }));

    const handleExport = () => {
        if (activities.length === 0) return;
        exportActivitiesToExcel(activities);
    };

    return (
        <div className="space-y-6">
            {/* Header */}
            <motion.div
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3 }}
                className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"
            >
                <div>
                    <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
                        Activities
                    </h1>
                    <p className="text-sm text-muted-foreground">
                        Browse your full activity history and start new sessions.
                    </p>
                </div>
                <div className="flex flex-wrap gap-2">
                    <Button
                        variant="outline"
                        size="sm"
                        onClick={handleExport}
                        disabled={activities.length === 0}
                    >
                        <Download className="h-4 w-4" />
                        Export Excel
                    </Button>
                    <Button asChild size="sm">
                        <Link to={ROUTES.activityRecord}>
                            <Plus className="h-4 w-4" />
                            Record activity
                        </Link>
                    </Button>
                </div>
            </motion.div>

            <div className="grid gap-6 lg:grid-cols-[280px_1fr]">
                {/* Filters sidebar (lg+) / stacked (mobile) */}
                <Card className="h-fit p-4 lg:sticky lg:top-20">
                    <ActivityFilters value={filters} onChange={setFilters} />
                </Card>

                <div className="space-y-3">
                    {/* List */}
                    {isLoading ? (
                        <ActivitiesSkeleton />
                    ) : activities.length === 0 ? (
                        <EmptyState />
                    ) : (
                        <>
                            <div className="space-y-2">
                                {activities.map((activity) => (
                                    <ActivityRow key={activity.id} activity={activity} />
                                ))}
                            </div>

                            {/* Pagination */}
                            {pagination && pagination.total_pages > 1 && (
                                <div className="flex items-center justify-between pt-2">
                                    <p className="text-xs text-muted-foreground">
                                        Page {pagination.page} of {pagination.total_pages}
                                        {' · '}
                                        {pagination.total} activities
                                    </p>
                                    <div className="flex gap-1.5">
                                        <Button
                                            variant="outline"
                                            size="sm"
                                            onClick={() => goPage(Math.max(1, pagination.page - 1))}
                                            disabled={pagination.page <= 1 || isFetching}
                                        >
                                            <ChevronLeft className="h-4 w-4" />
                                            Prev
                                        </Button>
                                        <Button
                                            variant="outline"
                                            size="sm"
                                            onClick={() =>
                                                goPage(
                                                    Math.min(pagination.total_pages, pagination.page + 1),
                                                )
                                            }
                                            disabled={
                                                pagination.page >= pagination.total_pages || isFetching
                                            }
                                        >
                                            Next
                                            <ChevronRight className="h-4 w-4" />
                                        </Button>
                                    </div>
                                </div>
                            )}
                        </>
                    )}
                </div>
            </div>
        </div>
    );
}

function ActivitiesSkeleton() {
    return (
        <div className="space-y-2">
            {Array.from({ length: 5 }).map((_, i) => (
                <Skeleton key={i} className="h-20 w-full" />
            ))}
        </div>
    );
}

function EmptyState() {
    return (
        <Card className="grid place-items-center p-12 text-center">
            <div className="space-y-3">
                <div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-primary/10 text-primary">
                    <Plus className="h-7 w-7" />
                </div>
                <div className="space-y-1">
                    <h3 className="text-base font-semibold">No activities yet</h3>
                    <p className="max-w-sm text-sm text-muted-foreground">
                        Record your first run, walk, or workout to see it show up here.
                    </p>
                </div>
                <Button asChild size="sm">
                    <Link to={ROUTES.activityRecord}>
                        <Plus className="h-4 w-4" />
                        Record activity
                    </Link>
                </Button>
            </div>
        </Card>
    );
}
