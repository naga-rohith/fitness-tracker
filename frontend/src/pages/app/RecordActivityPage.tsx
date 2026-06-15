import { useCallback, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
    AlertCircle,
    Clock,
    Flame,
    MapPin,
    Pause,
    Play,
    Square,
} from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ActivityTypePicker } from '@/components/activities/ActivityTypePicker';
import { ActivityMap } from '@/components/activities/ActivityMap';
import { useGeoTracker } from '@/hooks/useGeoTracker';
import { activitiesApi } from '@/lib/api/activities.api';
import { ROUTES } from '@/lib/routes';
import { cn, formatDistance, formatDuration } from '@/lib/utils';
import type { ActivityType, RoutePoint } from '@/types/activity.types';

type RecorderStatus = 'idle' | 'starting' | 'recording' | 'paused' | 'saving';

export default function RecordActivityPage() {
    const navigate = useNavigate();
    const [activityType, setActivityType] = useState<ActivityType>('RUN');
    const [activityId, setActivityId] = useState<string | null>(null);
    const [status, setStatus] = useState<RecorderStatus>('idle');

    // Buffer flush callback — runs every 30s while recording.
    const handleFlush = useCallback(
        async (batch: RoutePoint[]) => {
            if (!activityId || batch.length === 0) return;
            await activitiesApi.uploadRoute(activityId, batch);
        },
        [activityId],
    );

    const tracker = useGeoTracker({
        onFlush: handleFlush,
        flushIntervalMs: 30_000,
    });

    const handleStart = async () => {
        if (status !== 'idle') return;
        setStatus('starting');
        try {
            const id = await activitiesApi.start(activityType);
            setActivityId(id);
            tracker.start();
            setStatus('recording');
        } catch (err) {
            console.error('Failed to start activity:', err);
            toast.error('Could not start activity. Try again.');
            setStatus('idle');
        }
    };

    const handlePauseResume = () => {
        if (status === 'recording') {
            tracker.pause();
            setStatus('paused');
        } else if (status === 'paused') {
            tracker.resume();
            setStatus('recording');
        }
    };

    const handleStop = async () => {
        if (!activityId) return;
        if (status !== 'recording' && status !== 'paused') return;
        setStatus('saving');

        try {
            await tracker.stop();

            // Only finalize if we actually have samples + enough duration.
            // Backend rejects sessions under 60s.
            const durationToSave = Math.max(60, tracker.durationS);
            if (tracker.points.length === 0) {
                toast.error('No GPS samples captured — try again outdoors.');
                setStatus('idle');
                return;
            }

            await activitiesApi.end(activityId, {
                duration_s: durationToSave,
                samples: tracker.points.map((p) => ({
                    ts: p.ts,
                    lat: p.lat,
                    lng: p.lng,
                    ...(p.hr !== undefined ? { hr: p.hr } : {}),
                })),
            });

            toast.success('Activity saved');
            navigate(ROUTES.activityDetail(activityId));
        } catch (err) {
            console.error('Failed to finalize activity:', err);
            toast.error('Could not save activity. Your samples are still uploaded — try again from the list.');
            setStatus('paused');
        }
    };

    const isRecording = status === 'recording' || status === 'paused';

    return (
        <div className="space-y-6">
            <motion.div
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3 }}
            >
                <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
                    Record activity
                </h1>
                <p className="text-sm text-muted-foreground">
                    Live GPS tracking with auto-saved route every 30 seconds.
                </p>
            </motion.div>

            {tracker.error && (
                <Card className="border-destructive/40 bg-destructive/5">
                    <CardContent className="flex items-start gap-3 p-4 text-sm text-destructive">
                        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                        <p>{tracker.error}</p>
                    </CardContent>
                </Card>
            )}

            {!isRecording && (
                <Card>
                    <CardHeader>
                        <CardTitle className="text-base">Choose activity</CardTitle>
                    </CardHeader>
                    <CardContent className="p-4 pt-0">
                        <ActivityTypePicker
                            value={activityType}
                            onChange={setActivityType}
                        />
                    </CardContent>
                </Card>
            )}

            {/* Live stats */}
            {isRecording && (
                <div className="grid grid-cols-3 gap-3">
                    <StatTile
                        Icon={Clock}
                        label="Duration"
                        value={formatDuration(tracker.durationS)}
                    />
                    <StatTile
                        Icon={MapPin}
                        label="Distance"
                        value={formatDistance(tracker.distanceM)}
                    />
                    <StatTile
                        Icon={Flame}
                        label="Samples"
                        value={String(tracker.points.length)}
                    />
                </div>
            )}

            {/* Map — always rendered during recording so the user sees real
                tiles immediately. The overlay shows the GPS state until the
                first position fix arrives. */}
            <ActivityMap
                points={tracker.points.map((p) => ({ lat: p.lat, lng: p.lng }))}
                activityType={activityType}
                livePosition={tracker.currentPosition}
                followLive={isRecording}
                alwaysShowMap={isRecording}
                overlayMessage={
                    isRecording && !tracker.currentPosition
                        ? 'Waiting for GPS signal…'
                        : null
                }
                height="380px"
            />

            {/* Controls */}
            <div className="flex flex-wrap justify-center gap-3">
                {status === 'idle' && (
                    <Button size="lg" onClick={handleStart} className="min-w-40">
                        <Play className="h-5 w-5" />
                        Start
                    </Button>
                )}
                {status === 'starting' && (
                    <Button size="lg" disabled className="min-w-40">
                        Starting…
                    </Button>
                )}
                {(status === 'recording' || status === 'paused') && (
                    <>
                        <Button
                            variant="secondary"
                            size="lg"
                            onClick={handlePauseResume}
                            className="min-w-32"
                        >
                            {status === 'paused' ? (
                                <>
                                    <Play className="h-5 w-5" />
                                    Resume
                                </>
                            ) : (
                                <>
                                    <Pause className="h-5 w-5" />
                                    Pause
                                </>
                            )}
                        </Button>
                        <Button
                            variant="destructive"
                            size="lg"
                            onClick={handleStop}
                            className="min-w-32"
                        >
                            <Square className="h-5 w-5" />
                            Stop & save
                        </Button>
                    </>
                )}
                {status === 'saving' && (
                    <Button size="lg" disabled className="min-w-40">
                        Saving…
                    </Button>
                )}
            </div>
        </div>
    );
}

function StatTile({
    Icon,
    label,
    value,
    className,
}: {
    Icon: typeof Clock;
    label: string;
    value: string;
    className?: string;
}) {
    return (
        <Card className={className}>
            <CardContent className="space-y-1 p-4">
                <p className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-wider text-muted-foreground">
                    <Icon className="h-3 w-3" />
                    {label}
                </p>
                <p className={cn('text-2xl font-bold tabular-nums')}>{value}</p>
            </CardContent>
        </Card>
    );
}
