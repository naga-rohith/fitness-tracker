import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { usersApi } from '@/lib/api/users.api';
import { QUERY_KEYS } from '@/lib/queryClient';
import { useAuthStore } from '@/stores/authStore';
import { TIMEZONE_OPTIONS } from '@/pages/onboarding/onboarding-schema';
import type { Profile } from '@/types/user.types';

const editSchema = z.object({
    dob: z.string().min(1, 'Date of birth is required'),
    sex: z.enum(['MALE', 'FEMALE', 'OTHER', 'PREFER_NOT_TO_SAY']),
    height_cm: z.coerce.number().min(50).max(272),
    weight_kg: z.coerce.number().min(20).max(500),
    resting_hr: z.coerce.number().min(30).max(110).optional().or(z.literal('').transform(() => undefined)),
    max_hr: z.coerce.number().min(100).max(230).optional().or(z.literal('').transform(() => undefined)),
    timezone: z.string().min(1),
    profile_visibility: z.enum(['PUBLIC', 'FRIENDS', 'PRIVATE']),
});

type EditFormValues = z.infer<typeof editSchema>;

const VISIBILITY_OPTIONS = [
    { value: 'PUBLIC', label: 'Public', hint: 'Anyone can find and view your profile.' },
    { value: 'FRIENDS', label: 'Friends only', hint: 'Only accepted friends see your details.' },
    { value: 'PRIVATE', label: 'Private', hint: 'Only you can see your profile.' },
] as const;

export function ProfileEditForm({ profile }: { profile: Profile }) {
    const setProfile = useAuthStore((s) => s.setProfile);
    const queryClient = useQueryClient();
    const [saving, setSaving] = useState(false);

    const {
        register,
        control,
        handleSubmit,
        formState: { errors, isDirty },
        reset,
    } = useForm<EditFormValues>({
        resolver: zodResolver(editSchema),
        defaultValues: {
            dob: profile.dob ?? '',
            sex: profile.sex ?? 'PREFER_NOT_TO_SAY',
            height_cm: profile.height_cm ?? undefined as unknown as number,
            weight_kg: profile.weight_kg ?? undefined as unknown as number,
            resting_hr: profile.resting_hr ?? undefined,
            max_hr: profile.max_hr ?? undefined,
            timezone: profile.timezone ?? 'Asia/Kolkata',
            profile_visibility: profile.profile_visibility ?? 'PUBLIC',
        },
    });

    const onSubmit = async (values: EditFormValues) => {
        setSaving(true);
        try {
            const updated = await usersApi.updateProfile(values);
            setProfile(updated);
            queryClient.setQueryData(QUERY_KEYS.me, updated);
            // Re-sync the form with the saved values (cleans `isDirty`).
            reset(values);
            toast.success('Profile updated.');
        } catch (err) {
            const message =
                (err as { response?: { data?: { message?: string } } })?.response?.data
                    ?.message ?? "Couldn't save your changes.";
            toast.error(message);
        } finally {
            setSaving(false);
        }
    };

    return (
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6" noValidate>
            <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Date of birth" error={errors.dob?.message}>
                    <Input
                        type="date"
                        max={new Date().toISOString().split('T')[0]}
                        {...register('dob')}
                    />
                </Field>
                <Field label="Sex" error={errors.sex?.message}>
                    <select
                        className="flex h-11 w-full rounded-lg border border-input bg-background px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        {...register('sex')}
                    >
                        <option value="MALE">Male</option>
                        <option value="FEMALE">Female</option>
                        <option value="OTHER">Other</option>
                        <option value="PREFER_NOT_TO_SAY">Prefer not to say</option>
                    </select>
                </Field>

                <Field label="Height (cm)" error={errors.height_cm?.message}>
                    <Input type="number" step="0.1" min={50} max={272} {...register('height_cm')} />
                </Field>
                <Field label="Weight (kg)" error={errors.weight_kg?.message}>
                    <Input type="number" step="0.1" min={20} max={500} {...register('weight_kg')} />
                </Field>

                <Field
                    label="Resting HR (bpm)"
                    hint="Used to compute your zones"
                    error={errors.resting_hr?.message}
                >
                    <Input type="number" min={30} max={110} {...register('resting_hr')} />
                </Field>
                <Field label="Max HR (bpm)" error={errors.max_hr?.message}>
                    <Input type="number" min={100} max={230} {...register('max_hr')} />
                </Field>

                <Field label="Timezone" error={errors.timezone?.message}>
                    <select
                        className="flex h-11 w-full rounded-lg border border-input bg-background px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        {...register('timezone')}
                    >
                        {TIMEZONE_OPTIONS.map((tz) => (
                            <option key={tz.value} value={tz.value}>
                                {tz.label}
                            </option>
                        ))}
                    </select>
                </Field>
            </div>

            <div className="space-y-2">
                <Label>Profile visibility</Label>
                <Controller
                    name="profile_visibility"
                    control={control}
                    render={({ field }) => (
                        <div className="grid gap-2 sm:grid-cols-3">
                            {VISIBILITY_OPTIONS.map((opt) => {
                                const active = field.value === opt.value;
                                return (
                                    <button
                                        key={opt.value}
                                        type="button"
                                        onClick={() => field.onChange(opt.value)}
                                        className={
                                            active
                                                ? 'rounded-xl border-2 border-primary bg-primary/10 p-3 text-left shadow-glow-sm'
                                                : 'rounded-xl border-2 border-border p-3 text-left transition-colors hover:border-primary/40'
                                        }
                                    >
                                        <p className="text-sm font-semibold">{opt.label}</p>
                                        <p className="mt-0.5 text-xs text-muted-foreground">{opt.hint}</p>
                                    </button>
                                );
                            })}
                        </div>
                    )}
                />
            </div>

            <div className="flex items-center justify-end gap-2 border-t border-border/60 pt-6">
                <Button
                    type="button"
                    variant="ghost"
                    onClick={() => reset()}
                    disabled={!isDirty || saving}
                >
                    Reset
                </Button>
                <Button type="submit" disabled={!isDirty || saving}>
                    {saving ? (
                        <>
                            <Loader2 className="h-4 w-4 animate-spin" />
                            Saving...
                        </>
                    ) : (
                        'Save changes'
                    )}
                </Button>
            </div>
        </form>
    );
}

function Field({
    label,
    hint,
    error,
    children,
}: {
    label: string;
    hint?: string;
    error?: string;
    children: React.ReactNode;
}) {
    return (
        <div className="space-y-1.5">
            <Label>{label}</Label>
            {children}
            {hint && !error && <p className="text-xs text-muted-foreground">{hint}</p>}
            {error && <p className="text-xs text-destructive">{error}</p>}
        </div>
    );
}
