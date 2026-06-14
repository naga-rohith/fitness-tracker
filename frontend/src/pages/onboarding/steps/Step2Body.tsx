import { useMemo } from 'react';
import { useFormContext, useWatch } from 'react-hook-form';
import { Ruler, Scale } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';
import type { OnboardingFormValues } from '../onboarding-schema';

function getBmiCategory(bmi: number) {
    if (bmi < 18.5) return { label: 'Underweight', tone: 'text-blue-500' };
    if (bmi < 25) return { label: 'Healthy', tone: 'text-success' };
    if (bmi < 30) return { label: 'Overweight', tone: 'text-amber-500' };
    return { label: 'Obese', tone: 'text-destructive' };
}

export function Step2Body() {
    const {
        register,
        control,
        formState: { errors },
    } = useFormContext<OnboardingFormValues>();

    const height = useWatch({ control, name: 'height_cm' });
    const weight = useWatch({ control, name: 'weight_kg' });

    const bmiInfo = useMemo(() => {
        const h = Number(height);
        const w = Number(weight);
        if (!h || !w || h < 50 || w < 20) return null;
        const m = h / 100;
        const bmi = w / (m * m);
        return { bmi: bmi.toFixed(1), ...getBmiCategory(bmi) };
    }, [height, weight]);

    return (
        <div className="space-y-6">
            <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                    <Label htmlFor="height_cm" className="flex items-center gap-1.5">
                        <Ruler className="h-4 w-4 text-primary" />
                        Height
                    </Label>
                    <div className="relative">
                        <Input
                            id="height_cm"
                            type="number"
                            inputMode="decimal"
                            placeholder="175"
                            step="0.1"
                            min={50}
                            max={272}
                            className="pr-12"
                            {...register('height_cm')}
                        />
                        <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs font-medium text-muted-foreground">
                            cm
                        </span>
                    </div>
                    {errors.height_cm && (
                        <p className="text-xs text-destructive">{errors.height_cm.message}</p>
                    )}
                </div>

                <div className="space-y-1.5">
                    <Label htmlFor="weight_kg" className="flex items-center gap-1.5">
                        <Scale className="h-4 w-4 text-primary" />
                        Weight
                    </Label>
                    <div className="relative">
                        <Input
                            id="weight_kg"
                            type="number"
                            inputMode="decimal"
                            placeholder="70"
                            step="0.1"
                            min={20}
                            max={500}
                            className="pr-12"
                            {...register('weight_kg')}
                        />
                        <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs font-medium text-muted-foreground">
                            kg
                        </span>
                    </div>
                    {errors.weight_kg && (
                        <p className="text-xs text-destructive">{errors.weight_kg.message}</p>
                    )}
                </div>
            </div>

            {/* Live BMI preview */}
            <div className="rounded-xl border border-border/60 bg-muted/30 p-4">
                <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
                        Live BMI
                    </span>
                    {bmiInfo && (
                        <span className={cn('text-xs font-semibold', bmiInfo.tone)}>
                            {bmiInfo.label}
                        </span>
                    )}
                </div>
                <p className="mt-1 text-3xl font-bold tracking-tight">
                    {bmiInfo ? bmiInfo.bmi : <span className="text-muted-foreground">—</span>}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                    BMI is a quick reference. It doesn&apos;t account for muscle mass.
                </p>
            </div>
        </div>
    );
}
