import { motion } from 'framer-motion';
import { Check } from 'lucide-react';
import { cn } from '@/lib/utils';

const STEP_LABELS = ['Basics', 'Body', 'Activity', 'Photo'];

export function StepIndicator({
    current,
    total = 4,
}: {
    current: number;
    total?: number;
}) {
    return (
        <ol className="flex items-center justify-center gap-2 sm:gap-4">
            {Array.from({ length: total }).map((_, i) => {
                const stepNumber = i + 1;
                const isActive = current === stepNumber;
                const isComplete = current > stepNumber;
                const isUpcoming = current < stepNumber;
                return (
                    <li
                        key={stepNumber}
                        className="flex items-center"
                        aria-current={isActive ? 'step' : undefined}
                    >
                        <div className="relative flex flex-col items-center gap-2">
                            <div className="relative grid h-10 w-10 place-items-center">
                                {isActive && (
                                    <motion.span
                                        layoutId="onboarding-active-ring"
                                        className="absolute inset-0 rounded-full bg-primary shadow-glow-sm"
                                        transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                                    />
                                )}
                                <span
                                    className={cn(
                                        'relative grid h-9 w-9 place-items-center rounded-full text-sm font-bold transition-colors',
                                        isActive && 'text-primary-foreground',
                                        isComplete && 'bg-primary text-primary-foreground',
                                        isUpcoming && 'bg-muted text-muted-foreground',
                                    )}
                                >
                                    {isComplete ? <Check className="h-4 w-4" /> : stepNumber}
                                </span>
                            </div>
                            <span
                                className={cn(
                                    'hidden text-xs font-medium transition-colors sm:block',
                                    isActive ? 'text-foreground' : 'text-muted-foreground',
                                )}
                            >
                                {STEP_LABELS[i]}
                            </span>
                        </div>
                        {i < total - 1 && (
                            <div
                                className={cn(
                                    'mx-1 h-px w-8 transition-colors sm:mx-3 sm:w-16',
                                    isComplete ? 'bg-primary' : 'bg-border',
                                )}
                            />
                        )}
                    </li>
                );
            })}
        </ol>
    );
}
