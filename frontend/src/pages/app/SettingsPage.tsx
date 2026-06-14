import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Bell, KeyRound, Loader2, Palette as PaletteIcon, ShieldAlert, Smartphone, Trash2, UserCog } from 'lucide-react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { PalettePicker } from '@/components/settings/PalettePicker';
import { ThemeSwatch } from '@/components/settings/ThemeSwatch';
import { NotificationToggleRow } from '@/components/settings/NotificationToggleRow';
import { DangerCard } from '@/components/settings/DangerCard';
import { authApi } from '@/lib/api/auth.api';
import { integrationsApi } from '@/lib/api/integrations.api';
import { usersApi } from '@/lib/api/users.api';
import { ROUTES } from '@/lib/routes';
import { QUERY_KEYS } from '@/lib/queryClient';
import { useAuthStore } from '@/stores/authStore';
import { usePreferences } from '@/hooks/usePreferences';
import { useProfile } from '@/hooks/useProfile';
import { NOTIFICATION_TYPE_META, type NotificationType } from '@/types/notification.types';
import { cn } from '@/lib/utils';

export default function SettingsPage() {
    return (
        <div className="space-y-8">
            <div className="space-y-2">
                <h1 className="text-3xl font-bold tracking-tight">Settings</h1>
                <p className="text-muted-foreground">
                    Manage your appearance, notifications, privacy, and account.
                </p>
            </div>

            <Tabs defaultValue="appearance" className="space-y-6">
                <TabsList className="h-auto flex-wrap justify-start gap-1 bg-muted/40 p-1">
                    <TabsTrigger value="appearance" className="gap-1.5">
                        <PaletteIcon className="h-4 w-4" />
                        Appearance
                    </TabsTrigger>
                    <TabsTrigger value="notifications" className="gap-1.5">
                        <Bell className="h-4 w-4" />
                        Notifications
                    </TabsTrigger>
                    <TabsTrigger value="privacy" className="gap-1.5">
                        <KeyRound className="h-4 w-4" />
                        Privacy
                    </TabsTrigger>
                    <TabsTrigger value="account" className="gap-1.5">
                        <UserCog className="h-4 w-4" />
                        Account
                    </TabsTrigger>
                    <TabsTrigger value="danger" className="gap-1.5">
                        <ShieldAlert className="h-4 w-4" />
                        Danger zone
                    </TabsTrigger>
                </TabsList>

                <TabsContent value="appearance"><AppearanceTab /></TabsContent>
                <TabsContent value="notifications"><NotificationsTab /></TabsContent>
                <TabsContent value="privacy"><PrivacyTab /></TabsContent>
                <TabsContent value="account"><AccountTab /></TabsContent>
                <TabsContent value="danger"><DangerZoneTab /></TabsContent>
            </Tabs>
        </div>
    );
}

/* ----------------------------------------------------------------------------
 * APPEARANCE TAB
 * -------------------------------------------------------------------------- */
function AppearanceTab() {
    const { isLoading, isUpdating, update } = usePreferences();

    return (
        <div className="space-y-6">
            <Card>
                <CardHeader>
                    <CardTitle>Theme mode</CardTitle>
                    <CardDescription>
                        Choose how Pulse looks. System matches your device.
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    <ThemeSwatch
                        disabled={isLoading}
                        onChange={(mode) => update({ theme: mode })}
                    />
                </CardContent>
            </Card>

            <Card>
                <CardHeader>
                    <div className="flex items-center justify-between">
                        <div>
                            <CardTitle>Color palette</CardTitle>
                            <CardDescription>
                                Pick a vibe. Your data stays the same; only the colors change.
                            </CardDescription>
                        </div>
                        {isUpdating && (
                            <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                                <Loader2 className="h-3 w-3 animate-spin" />
                                Saving
                            </span>
                        )}
                    </div>
                </CardHeader>
                <CardContent>
                    <PalettePicker
                        disabled={isLoading}
                        onChange={(palette) => update({ palette })}
                    />
                </CardContent>
            </Card>
        </div>
    );
}

/* ----------------------------------------------------------------------------
 * NOTIFICATIONS TAB
 * -------------------------------------------------------------------------- */
function NotificationsTab() {
    const { preferences, isLoading, update } = usePreferences();

    const prefs = (preferences?.notification_prefs ?? {}) as Record<NotificationType, boolean>;

    const handleToggle = (type: NotificationType, checked: boolean) => {
        update({
            notification_prefs: {
                ...prefs,
                [type]: checked,
            },
        });
    };

    return (
        <Card>
            <CardHeader>
                <CardTitle>Notification preferences</CardTitle>
                <CardDescription>
                    Choose which alerts reach you. Defaults are on; turn off what you don&apos;t want.
                </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
                {NOTIFICATION_TYPE_META.map(({ type, label, description }) => (
                    <NotificationToggleRow
                        key={type}
                        label={label}
                        description={description}
                        checked={prefs[type] !== false}
                        onCheckedChange={(checked) => handleToggle(type, checked)}
                        disabled={isLoading}
                    />
                ))}
            </CardContent>
        </Card>
    );
}

/* ----------------------------------------------------------------------------
 * PRIVACY TAB
 * -------------------------------------------------------------------------- */
function PrivacyTab() {
    const { profile } = useProfile();
    const setProfile = useAuthStore((s) => s.setProfile);
    const queryClient = useQueryClient();

    const mutation = useMutation({
        mutationFn: (visibility: 'PUBLIC' | 'FRIENDS' | 'PRIVATE') =>
            usersApi.updateProfile({ profile_visibility: visibility }),
        onSuccess: (updated) => {
            setProfile(updated);
            queryClient.setQueryData(QUERY_KEYS.me, updated);
            toast.success('Visibility updated.');
        },
        onError: () => toast.error("Couldn't update visibility."),
    });

    if (!profile) return null;

    const options = [
        { value: 'PUBLIC', label: 'Public', hint: 'Anyone can find and view your profile.' },
        { value: 'FRIENDS', label: 'Friends only', hint: 'Only accepted friends see your details.' },
        { value: 'PRIVATE', label: 'Private', hint: 'Only you can see your profile.' },
    ] as const;

    return (
        <Card>
            <CardHeader>
                <CardTitle>Profile visibility</CardTitle>
                <CardDescription>
                    Control who sees your profile, activities, and stats.
                </CardDescription>
            </CardHeader>
            <CardContent className="grid gap-3 sm:grid-cols-3">
                {options.map((opt) => {
                    const active = profile.profile_visibility === opt.value;
                    return (
                        <button
                            key={opt.value}
                            type="button"
                            disabled={mutation.isPending}
                            onClick={() => mutation.mutate(opt.value)}
                            className={cn(
                                'rounded-xl border-2 p-4 text-left transition-all disabled:opacity-50',
                                active
                                    ? 'border-primary bg-primary/10 shadow-glow-sm'
                                    : 'border-border hover:border-primary/40',
                            )}
                        >
                            <p className="text-sm font-semibold">{opt.label}</p>
                            <p className="mt-1 text-xs text-muted-foreground">{opt.hint}</p>
                        </button>
                    );
                })}
            </CardContent>
        </Card>
    );
}

/* ----------------------------------------------------------------------------
 * ACCOUNT TAB
 * -------------------------------------------------------------------------- */
function AccountTab() {
    const profile = useAuthStore((s) => s.profile);

    const providersQuery = useQuery({
        queryKey: ['integrations', 'providers'],
        queryFn: integrationsApi.listProviders,
        staleTime: 60 * 60_000,
    });

    const connectMutation = useMutation({
        mutationFn: integrationsApi.connectMockDevice,
        onSuccess: (device) => {
            toast.success(`Connected ${device.vendor} (${device.model}).`);
        },
        onError: () => toast.error("Couldn't connect device."),
    });

    return (
        <div className="space-y-6">
            <Card>
                <CardHeader>
                    <CardTitle>Account</CardTitle>
                    <CardDescription>Your sign-in identity.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                    <ReadOnlyField label="Email" value={profile?.email ?? '—'} />
                    <ReadOnlyField label="Role" value={profile?.role ?? '—'} />
                </CardContent>
            </Card>

            <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                        <Smartphone className="h-4 w-4 text-primary" />
                        Connected devices
                    </CardTitle>
                    <CardDescription>
                        Pulse can pull steps, heart-rate, and sleep from any of these.
                    </CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                    {providersQuery.isLoading && (
                        <p className="text-sm text-muted-foreground">Loading providers...</p>
                    )}
                    {providersQuery.data?.map((p) => (
                        <div
                            key={p.id}
                            className="flex items-center justify-between gap-4 rounded-lg border border-border/60 p-3"
                        >
                            <div className="min-w-0">
                                <p className="truncate text-sm font-medium">{p.name}</p>
                                <Badge variant="outline" className="mt-1 text-[10px]">
                                    {p.type.replace('_', ' ')}
                                </Badge>
                            </div>
                            <Button
                                size="sm"
                                variant="outline"
                                onClick={() =>
                                    connectMutation.mutate({ type: p.type, vendor: p.vendor })
                                }
                                disabled={connectMutation.isPending}
                            >
                                Connect
                            </Button>
                        </div>
                    ))}
                </CardContent>
            </Card>
        </div>
    );
}

function ReadOnlyField({ label, value }: { label: string; value: string }) {
    return (
        <div className="space-y-1">
            <Label className="text-xs uppercase tracking-wider text-muted-foreground">{label}</Label>
            <p className="text-sm font-medium">{value}</p>
        </div>
    );
}

/* ----------------------------------------------------------------------------
 * DANGER ZONE TAB
 * -------------------------------------------------------------------------- */
function DangerZoneTab() {
    const navigate = useNavigate();
    const refreshToken = useAuthStore((s) => s.refreshToken);
    const clearSession = useAuthStore((s) => s.clearSession);
    const [confirmDelete, setConfirmDelete] = useState(false);
    const [signingOut, setSigningOut] = useState(false);

    const handleSignOut = async () => {
        setSigningOut(true);
        try {
            if (refreshToken) {
                try {
                    await authApi.logout(refreshToken);
                } catch {
                    // ignore
                }
            }
        } finally {
            clearSession();
            navigate(ROUTES.login, { replace: true });
        }
    };

    return (
        <div className="space-y-6">
            <DangerCard
                title="Sign out everywhere"
                description="End all your active sessions on every device."
            >
                <Button variant="destructive" onClick={handleSignOut} disabled={signingOut}>
                    {signingOut ? (
                        <>
                            <Loader2 className="h-4 w-4 animate-spin" />
                            Signing out...
                        </>
                    ) : (
                        'Sign out of all devices'
                    )}
                </Button>
            </DangerCard>

            <DangerCard
                title="Delete account"
                description="This permanently removes your profile, activities, friends, and history. Your data cannot be recovered."
            >
                <Button
                    variant="destructive"
                    onClick={() => setConfirmDelete(true)}
                >
                    <Trash2 className="h-4 w-4" />
                    Delete my account
                </Button>
            </DangerCard>

            <Dialog open={confirmDelete} onOpenChange={setConfirmDelete}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Delete your account?</DialogTitle>
                        <DialogDescription>
                            This action will be available in a future sprint. For now, account
                            deletion is disabled — reach out to support if you need to delete your
                            data.
                        </DialogDescription>
                    </DialogHeader>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setConfirmDelete(false)}>
                            Got it
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
}

// Avoid TS warning about unused useMemo import; reserved for future tabs
void useMemo;
