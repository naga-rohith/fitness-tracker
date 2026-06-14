import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { FormProvider, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft, ArrowRight, Loader2, LogOut } from 'lucide-react';
import { toast } from 'sonner';
import { useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { PulseHeartIcon } from '@/components/layouts/BrandMark';
import { authApi } from '@/lib/api/auth.api';
import { usersApi } from '@/lib/api/users.api';
import { QUERY_KEYS } from '@/lib/queryClient';
import { ROUTES } from '@/lib/routes';
import { useAuthStore } from '@/stores/authStore';
import { StepIndicator } from './StepIndicator';
import { Step1Basics } from './steps/Step1Basics';
import { Step2Body } from './steps/Step2Body';
import { Step3Activity } from './steps/Step3Activity';
import { Step4Photo } from './steps/Step4Photo';
import {
    STEP_FIELDS,
    STEP_META,
    onboardingSchema,
    type OnboardingFormValues,
} from './onboarding-schema';

const STEPS = [Step1Basics, Step2Body, Step3Activity, Step4Photo] as const;
const TOTAL_STEPS = STEPS.length;

export default function OnboardingFlow() {
    const navigate = useNavigate();
    const queryClient = useQueryClient();
    const refreshToken = useAuthStore((s) => s.refreshToken);
    const clearSession = useAuthStore((s) => s.clearSession);
    const setProfile = useAuthStore((s) => s.setProfile);

    const [stepIndex, setStepIndex] = useState(0);
    const [submitting, setSubmitting] = useState(false);
    const [confirmExit, setConfirmExit] = useState(false);

    const form = useForm<OnboardingFormValues>({
        resolver: zodResolver(onboardingSchema),
        mode: 'onChange',
        defaultValues: {
            dob: '',
            sex: undefined as unknown as OnboardingFormValues['sex'],
            height_cm: undefined as unknown as number,
            weight_kg: undefined as unknown as number,
            resting_hr: undefined,
            max_hr: undefined,
            timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Kolkata',
            profile_image: undefined,
        },
    });

    const ActiveStep = STEPS[stepIndex]!;
    const meta = STEP_META[stepIndex]!;
    const isFirst = stepIndex === 0;
    const isLast = stepIndex === TOTAL_STEPS - 1;

    const handleNext = async () => {
        const fields = STEP_FIELDS[stepIndex];
        if (!fields) return;
        const valid = await form.trigger(fields as readonly (keyof OnboardingFormValues)[]);
        if (!valid) return;
        setStepIndex((i) => Math.min(i + 1, TOTAL_STEPS - 1));
    };

    const handleBack = () => setStepIndex((i) => Math.max(i - 1, 0));

    const onSubmit = async (values: OnboardingFormValues) => {
        setSubmitting(true);
        try {
            // 1. Submit core profile (without image — backend caps JSON at 2MB but
            //    sending the image separately matches the existing API contract).
            const { profile_image, ...core } = values;
            const profile = await usersApi.completeOnboarding({
                dob: core.dob,
                sex: core.sex,
                height_cm: core.height_cm,
                weight_kg: core.weight_kg,
                resting_hr: core.resting_hr,
                max_hr: core.max_hr,
                timezone: core.timezone,
            });

            // 2. If they picked a photo, upload it (best-effort — failures don't
            //    block onboarding).
            let finalProfile = profile;
            if (profile_image) {
                try {
                    finalProfile = await usersApi.uploadProfileImage(profile_image);
                } catch {
                    toast.warning('Profile saved, but photo upload failed. You can try again from Settings.');
                }
            }

            setProfile(finalProfile);
            queryClient.setQueryData(QUERY_KEYS.me, finalProfile);

            toast.success("You're all set! Welcome to Pulse.");
            navigate(ROUTES.dashboard, { replace: true });
        } catch (err) {
            const message =
                (err as { response?: { data?: { message?: string } } })?.response?.data
                    ?.message ?? "Couldn't save your profile. Please try again.";
            toast.error(message);
        } finally {
            setSubmitting(false);
        }
    };

    const handleExit = async () => {
        if (refreshToken) {
            try {
                await authApi.logout(refreshToken);
            } catch {
                // ignore
            }
        }
        clearSession();
        navigate(ROUTES.login, { replace: true });
    };

    return (
        <div className="relative min-h-dvh bg-gradient-to-br from-background via-background to-accent/30 px-4 py-8 sm:py-12">
            {/* Decorative blobs */}
            <div className="pointer-events-none absolute inset-0 overflow-hidden">
                <div className="absolute -left-32 top-20 h-72 w-72 rounded-full bg-brand-orange/15 blur-3xl" />
                <div className="absolute -right-24 bottom-20 h-80 w-80 rounded-full bg-brand-lavender/15 blur-3xl" />
            </div>

            <div className="relative mx-auto flex max-w-2xl flex-col gap-8">
                {/* Header */}
                <header className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-2">
                        <PulseHeartIcon className="h-6 w-6 text-primary" />
                        <span className="text-lg font-bold tracking-tight">Pulse</span>
                    </span>
                    <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setConfirmExit(true)}
                        className="text-muted-foreground hover:text-foreground"
                    >
                        <LogOut className="h-4 w-4" />
                        Save for later
                    </Button>
                </header>

                {/* Step indicator */}
                <StepIndicator current={stepIndex + 1} total={TOTAL_STEPS} />

                {/* Form card */}
                <FormProvider {...form}>
                    <form onSubmit={form.handleSubmit(onSubmit)} noValidate>
                        <Card className="shadow-elevated">
                            <CardContent className="space-y-6 p-6 sm:p-8">
                                <div className="space-y-2">
                                    <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
                                        {meta.title}
                                    </h1>
                                    <p className="text-sm text-muted-foreground">{meta.subtitle}</p>
                                </div>

                                <AnimatePresence mode="wait" initial={false}>
                                    <motion.div
                                        key={stepIndex}
                                        initial={{ opacity: 0, x: 24 }}
                                        animate={{ opacity: 1, x: 0 }}
                                        exit={{ opacity: 0, x: -24 }}
                                        transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                                    >
                                        <ActiveStep />
                                    </motion.div>
                                </AnimatePresence>

                                <div className="flex items-center justify-between gap-3 border-t border-border/60 pt-6">
                                    <Button
                                        type="button"
                                        variant="ghost"
                                        onClick={handleBack}
                                        disabled={isFirst}
                                    >
                                        <ArrowLeft className="h-4 w-4" />
                                        Back
                                    </Button>

                                    <p className="hidden text-xs text-muted-foreground sm:block">
                                        Step {stepIndex + 1} of {TOTAL_STEPS}
                                    </p>

                                    {isLast ? (
                                        <Button type="submit" disabled={submitting}>
                                            {submitting ? (
                                                <>
                                                    <Loader2 className="h-4 w-4 animate-spin" />
                                                    Setting up...
                                                </>
                                            ) : (
                                                <>
                                                    Finish
                                                    <ArrowRight className="h-4 w-4" />
                                                </>
                                            )}
                                        </Button>
                                    ) : (
                                        <Button type="button" onClick={handleNext}>
                                            Next
                                            <ArrowRight className="h-4 w-4" />
                                        </Button>
                                    )}
                                </div>
                            </CardContent>
                        </Card>
                    </form>
                </FormProvider>
            </div>

            {/* Exit confirmation */}
            <Dialog open={confirmExit} onOpenChange={setConfirmExit}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Leave onboarding?</DialogTitle>
                        <DialogDescription>
                            We won&apos;t save your progress. You&apos;ll need to start fresh next time
                            you log in.
                        </DialogDescription>
                    </DialogHeader>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setConfirmExit(false)}>
                            Stay
                        </Button>
                        <Button variant="destructive" onClick={handleExit}>
                            Sign out
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
}
