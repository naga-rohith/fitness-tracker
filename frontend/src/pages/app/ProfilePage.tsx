import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Calendar, Camera, Mail, ShieldCheck } from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useProfile } from '@/hooks/useProfile';
import { useAuthStore } from '@/stores/authStore';
import { ProfileStatsCard } from '@/components/profile/ProfileStatsCard';
import { ProfileEditForm } from '@/components/profile/ProfileEditForm';
import { ImageUploadDialog } from '@/components/profile/ImageUploadDialog';
import { api, unwrap } from '@/lib/api/client';
import { QUERY_KEYS } from '@/lib/queryClient';
import { formatDate, getInitials } from '@/lib/utils';

const monthYear = new Intl.DateTimeFormat('en-US', { month: 'long', year: 'numeric' });

export default function ProfilePage() {
    const profile = useAuthStore((s) => s.profile);
    const { isLoading } = useProfile();
    const [imageOpen, setImageOpen] = useState(false);

    // Stats — pulled from existing endpoints when available.
    const { data: achievements } = useQuery({
        queryKey: QUERY_KEYS.achievementsMe,
        queryFn: async () => {
            const res = await api.get('/achievements/me');
            return unwrap<{ unlocked: unknown[]; stats?: { workouts?: number; streak_days?: number } }>(res);
        },
        enabled: Boolean(profile),
        staleTime: 5 * 60_000,
    });

    const { data: friends } = useQuery({
        queryKey: ['social', 'friends'],
        queryFn: async () => {
            const res = await api.get('/social/friends');
            return unwrap<{ friends: unknown[] }>(res).friends;
        },
        enabled: Boolean(profile),
        staleTime: 5 * 60_000,
    });

    if (isLoading && !profile) {
        return (
            <div className="space-y-6">
                <Skeleton className="h-56 w-full" />
                <Skeleton className="h-32 w-full" />
                <Skeleton className="h-96 w-full" />
            </div>
        );
    }
    if (!profile) return null;

    const displayName = profile.name || profile.email || 'Pulse user';
    const createdAt = profile.created_at && !Number.isNaN(new Date(profile.created_at).getTime())
        ? new Date(profile.created_at)
        : null;
    const memberSince = createdAt ? `Member since ${monthYear.format(createdAt)}` : null;

    return (
        <div className="space-y-6">
            {/* Hero */}
            <Card className="overflow-hidden">
                <div className="h-32 bg-gradient-sunrise" />
                <CardContent className="-mt-12 flex flex-col gap-6 px-6 pb-6 sm:flex-row sm:items-end">
                    <div className="relative">
                        <Avatar className="h-28 w-28 border-4 border-background shadow-elevated">
                            {profile.profile_image ? (
                                <AvatarImage src={profile.profile_image} alt={displayName} />
                            ) : null}
                            <AvatarFallback className="bg-primary/20 text-2xl text-primary">
                                {getInitials(displayName)}
                            </AvatarFallback>
                        </Avatar>
                        <Button
                            type="button"
                            variant="default"
                            size="icon"
                            onClick={() => setImageOpen(true)}
                            className="absolute -bottom-1 -right-1 h-9 w-9 rounded-full shadow-elevated"
                            aria-label="Update photo"
                        >
                            <Camera className="h-4 w-4" />
                        </Button>
                    </div>
                    <div className="flex-1 space-y-2">
                        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
                            {displayName}
                        </h1>
                        <div className="flex flex-wrap items-center gap-2">
                            <Badge>{profile.role}</Badge>
                            <Badge variant="lavender">
                                <ShieldCheck className="h-3 w-3" />
                                Verified
                            </Badge>
                        </div>
                        <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
                            <span className="flex items-center gap-1.5">
                                <Mail className="h-3.5 w-3.5" />
                                {profile.email}
                            </span>
                            {memberSince && (
                                <span className="flex items-center gap-1.5">
                                    <Calendar className="h-3.5 w-3.5" />
                                    {memberSince}
                                </span>
                            )}
                        </div>
                    </div>
                </CardContent>
            </Card>

            {/* Stats */}
            <ProfileStatsCard
                workouts={achievements?.stats?.workouts ?? null}
                friends={Array.isArray(friends) ? friends.length : null}
                achievements={achievements?.unlocked?.length ?? null}
                streakDays={achievements?.stats?.streak_days ?? null}
            />

            {/* Tabs */}
            <Card>
                <CardContent className="p-6">
                    <Tabs defaultValue="overview">
                        <TabsList className="mb-6">
                            <TabsTrigger value="overview">Overview</TabsTrigger>
                            <TabsTrigger value="edit">Edit</TabsTrigger>
                        </TabsList>

                        <TabsContent value="overview" className="space-y-6">
                            <Section title="Body metrics">
                                <Metric label="Height" value={profile.height_cm ? `${profile.height_cm} cm` : '—'} />
                                <Metric label="Weight" value={profile.weight_kg ? `${profile.weight_kg} kg` : '—'} />
                                <Metric
                                    label="Resting HR"
                                    value={profile.resting_hr ? `${profile.resting_hr} bpm` : '—'}
                                />
                                <Metric
                                    label="Max HR"
                                    value={profile.max_hr ? `${profile.max_hr} bpm` : '—'}
                                />
                            </Section>
                            <Section title="Account">
                                <Metric label="Sex" value={profile.sex ?? '—'} />
                                <Metric label="DOB" value={formatDate(profile.dob)} />
                                <Metric label="Timezone" value={profile.timezone ?? '—'} />
                                <Metric label="Visibility" value={profile.profile_visibility ?? '—'} />
                            </Section>
                        </TabsContent>

                        <TabsContent value="edit">
                            <ProfileEditForm profile={profile} />
                        </TabsContent>
                    </Tabs>
                </CardContent>
            </Card>

            <ImageUploadDialog
                open={imageOpen}
                onOpenChange={setImageOpen}
                currentImage={profile.profile_image}
                displayName={displayName}
            />
        </div>
    );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
    return (
        <div>
            <h3 className="mb-3 text-xs font-semibold uppercase tracking-widest text-muted-foreground">
                {title}
            </h3>
            <dl className="grid grid-cols-2 gap-4 sm:grid-cols-4">{children}</dl>
        </div>
    );
}

function Metric({ label, value }: { label: string; value: React.ReactNode }) {
    return (
        <div className="rounded-lg border border-border/60 bg-muted/30 p-3">
            <dt className="text-xs text-muted-foreground">{label}</dt>
            <dd className="mt-1 text-sm font-semibold">{value}</dd>
        </div>
    );
}
