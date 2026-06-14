import { motion } from 'framer-motion';
import { ArrowDown, ArrowUp, type LucideIcon } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { AnimatedNumber } from '@/components/motion/AnimatedNumber';
import { formatNumber } from '@/lib/utils';
import { cn } from '@/lib/utils';

interface MetricCardProps {
    label: string;
    value: number | null | undefined;
    unit?: string;
    Icon: LucideIcon;
    tone?: 'primary' | 'lavender' | 'coral' | 'mint' | 'amber';
    deltaPct?: number | null;
    loading?: boolean;
    description?: string;
}

const TONE_BG: Record<NonNullable<MetricCardProps['tone']>, string> = {
    primary: 'bg-primary/10 text-primary',
    lavender: 'bg-brand-lavender/10 text-brand-lavender',
    coral: 'bg-brand-coral/10 text-brand-coral',
    mint: 'bg-success/10 text-success',
    amber: 'bg-amber-500/10 text-amber-500',
};

export function MetricCard({
    label,
    value,
    unit,
    Icon,
    tone = 'primary',
    deltaPct,
    loading,
    description,
}: MetricCardProps) {
    const isPositive = typeof deltaPct === 'number' && deltaPct >= 0;

    return (
        <motion.div whileHover={{ y: -2 }} transition={{ duration: 0.18 }}>
            <Card className="h-full">
                <CardContent className="p-5">
                    <div className="flex items-start justify-between gap-3">
                        <div className="space-y-1">
                            <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
                                {label}
                            </p>
                            {loading || value === null || value === undefined ? (
                                <Skeleton className="mt-1 h-8 w-24" />
                            ) : (
                                <p className="flex items-baseline gap-1 text-3xl font-bold tracking-tight">
                                    <AnimatedNumber value={value} format={(v) => formatNumber(v)} />
                                    {unit && (
                                        <span className="text-sm font-medium text-muted-foreground">
                                            {unit}
                                        </span>
                                    )}
                                </p>
                            )}
                            {typeof deltaPct === 'number' && (
                                <span
                                    className={cn(
                                        'inline-flex items-center gap-0.5 text-xs font-semibold',
                                        isPositive ? 'text-success' : 'text-destructive',
                                    )}
                                >
                                    {isPositive ? (
                                        <ArrowUp className="h-3 w-3" />
                                    ) : (
                                        <ArrowDown className="h-3 w-3" />
                                    )}
                                    {Math.abs(deltaPct).toFixed(1)}% vs last week
                                </span>
                            )}
                            {description && !deltaPct && (
                                <p className="text-xs text-muted-foreground">{description}</p>
                            )}
                        </div>
                        <div className={cn('grid h-10 w-10 place-items-center rounded-xl', TONE_BG[tone])}>
                            <Icon className="h-5 w-5" />
                        </div>
                    </div>
                </CardContent>
            </Card>
        </motion.div>
    );
}
