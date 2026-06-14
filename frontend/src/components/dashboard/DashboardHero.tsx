import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, Play } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ROUTES } from '@/lib/routes';
import { useAuthStore } from '@/stores/authStore';

function greeting(): string {
    const h = new Date().getHours();
    if (h < 5) return 'Still up?';
    if (h < 12) return 'Good morning';
    if (h < 17) return 'Good afternoon';
    if (h < 21) return 'Good evening';
    return 'Good night';
}

const MOTIVATIONS = [
    'Movement is a celebration of what your body can do.',
    "Today's effort is tomorrow's strength.",
    'Small steps stack into big change.',
    'Your future self is watching — make them proud.',
    "Show up. That's most of the battle.",
];

function pickMotivation(): string {
    const idx = new Date().getDate() % MOTIVATIONS.length;
    return MOTIVATIONS[idx]!;
}

export function DashboardHero() {
    const profile = useAuthStore((s) => s.profile);
    const firstName = profile?.name?.split(' ')[0] ?? 'there';

    return (
        <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
            className="relative overflow-hidden rounded-2xl bg-gradient-sunrise p-6 text-primary-foreground shadow-elevated sm:p-8"
        >
            {/* Soft decorative blob */}
            <div className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-white/15 blur-3xl" />
            <div className="pointer-events-none absolute -bottom-20 -left-16 h-48 w-48 rounded-full bg-brand-lavender/30 blur-3xl" />

            <div className="relative flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
                <div className="space-y-1.5">
                    <p className="text-sm font-medium text-white/85">{greeting()},</p>
                    <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
                        {firstName}
                    </h1>
                    <p className="max-w-md text-sm text-white/85">{pickMotivation()}</p>
                </div>
                <div className="flex flex-wrap gap-2">
                    <Button asChild variant="secondary" className="bg-white text-primary hover:bg-white/90">
                        <Link to={ROUTES.activityRecord}>
                            <Play className="h-4 w-4" />
                            Start workout
                        </Link>
                    </Button>
                    <Button
                        asChild
                        variant="ghost"
                        className="text-white hover:bg-white/15 hover:text-white"
                    >
                        <Link to={ROUTES.health}>
                            Health
                            <ArrowRight className="h-4 w-4" />
                        </Link>
                    </Button>
                </div>
            </div>
        </motion.div>
    );
}
