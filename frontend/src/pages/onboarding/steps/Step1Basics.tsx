import { Controller, useFormContext } from 'react-hook-form';
import { Cake, ShieldQuestion, User, UserCircle, Users } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';
import type { OnboardingFormValues } from '../onboarding-schema';

const SEX_OPTIONS = [
    { value: 'MALE', label: 'Male', Icon: User },
    { value: 'FEMALE', label: 'Female', Icon: UserCircle },
    { value: 'OTHER', label: 'Other', Icon: Users },
    { value: 'PREFER_NOT_TO_SAY', label: 'Prefer not to say', Icon: ShieldQuestion },
] as const;

export function Step1Basics() {
    const {
        register,
        control,
        formState: { errors },
    } = useFormContext<OnboardingFormValues>();

    return (
        <div className="space-y-6">
            <div className="space-y-1.5">
                <Label htmlFor="dob" className="flex items-center gap-1.5">
                    <Cake className="h-4 w-4 text-primary" />
                    Date of birth
                </Label>
                <Input
                    id="dob"
                    type="date"
                    max={new Date().toISOString().split('T')[0]}
                    {...register('dob')}
                />
                {errors.dob && (
                    <p className="text-xs text-destructive">{errors.dob.message}</p>
                )}
            </div>

            <div className="space-y-3">
                <Label>Sex</Label>
                <Controller
                    name="sex"
                    control={control}
                    render={({ field }) => (
                        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                            {SEX_OPTIONS.map(({ value, label, Icon }) => {
                                const active = field.value === value;
                                return (
                                    <button
                                        key={value}
                                        type="button"
                                        onClick={() => field.onChange(value)}
                                        onBlur={field.onBlur}
                                        className={cn(
                                            'flex flex-col items-center gap-2 rounded-xl border-2 p-4 text-sm font-medium transition-all',
                                            active
                                                ? 'border-primary bg-primary/10 text-primary shadow-glow-sm'
                                                : 'border-border text-foreground hover:border-primary/40 hover:bg-muted/50',
                                        )}
                                    >
                                        <Icon className="h-5 w-5" />
                                        <span className="text-center text-xs">{label}</span>
                                    </button>
                                );
                            })}
                        </div>
                    )}
                />
                {errors.sex && (
                    <p className="text-xs text-destructive">{errors.sex.message}</p>
                )}
            </div>
        </div>
    );
}
