import { useFormContext, useWatch } from 'react-hook-form';
import { Activity, Clock, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { TIMEZONE_OPTIONS, type OnboardingFormValues } from '../onboarding-schema';

export function Step3Activity() {
    const {
        register,
        setValue,
        control,
        formState: { errors },
    } = useFormContext<OnboardingFormValues>();

    const dob = useWatch({ control, name: 'dob' });

    const handleEstimateMaxHr = () => {
        if (!dob) return;
        const age = Math.floor(
            (Date.now() - new Date(dob).getTime()) / (365.25 * 864e5),
        );
        const estimated = 220 - age;
        setValue('max_hr', estimated, { shouldValidate: true, shouldDirty: true });
    };

    return (
        <div className="space-y-6">
            <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                    <Label htmlFor="resting_hr" className="flex items-center gap-1.5">
                        <Activity className="h-4 w-4 text-primary" />
                        Resting heart rate
                        <span className="text-xs font-normal text-muted-foreground">(optional)</span>
                    </Label>
                    <div className="relative">
                        <Input
                            id="resting_hr"
                            type="number"
                            inputMode="numeric"
                            placeholder="60"
                            min={30}
                            max={110}
                            className="pr-12"
                            {...register('resting_hr')}
                        />
                        <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs font-medium text-muted-foreground">
                            bpm
                        </span>
                    </div>
                    {errors.resting_hr && (
                        <p className="text-xs text-destructive">{errors.resting_hr.message}</p>
                    )}
                </div>

                <div className="space-y-1.5">
                    <div className="flex items-end justify-between">
                        <Label htmlFor="max_hr" className="flex items-center gap-1.5">
                            <Activity className="h-4 w-4 text-destructive" />
                            Max heart rate
                            <span className="text-xs font-normal text-muted-foreground">(optional)</span>
                        </Label>
                        {dob && (
                            <button
                                type="button"
                                onClick={handleEstimateMaxHr}
                                className="inline-flex items-center gap-1 text-[11px] font-semibold text-primary hover:underline"
                            >
                                <Sparkles className="h-3 w-3" />
                                Estimate
                            </button>
                        )}
                    </div>
                    <div className="relative">
                        <Input
                            id="max_hr"
                            type="number"
                            inputMode="numeric"
                            placeholder="190"
                            min={100}
                            max={230}
                            className="pr-12"
                            {...register('max_hr')}
                        />
                        <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs font-medium text-muted-foreground">
                            bpm
                        </span>
                    </div>
                    {errors.max_hr && (
                        <p className="text-xs text-destructive">{errors.max_hr.message}</p>
                    )}
                </div>
            </div>

            <div className="space-y-1.5">
                <Label htmlFor="timezone" className="flex items-center gap-1.5">
                    <Clock className="h-4 w-4 text-primary" />
                    Timezone
                </Label>
                <select
                    id="timezone"
                    className="flex h-11 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                    {...register('timezone')}
                >
                    {TIMEZONE_OPTIONS.map((tz) => (
                        <option key={tz.value} value={tz.value}>
                            {tz.label}
                        </option>
                    ))}
                </select>
                {errors.timezone && (
                    <p className="text-xs text-destructive">{errors.timezone.message}</p>
                )}
            </div>

            <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => {
                    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
                    if (tz) setValue('timezone', tz, { shouldDirty: true });
                }}
                className="w-full justify-start gap-1.5 text-xs text-muted-foreground hover:text-foreground"
            >
                <Sparkles className="h-3 w-3" />
                Detect from browser
            </Button>
        </div>
    );
}
