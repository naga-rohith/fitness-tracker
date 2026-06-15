import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Droplets, Moon, Play, Plus, Scale, X } from 'lucide-react';
import { LogSleepDialog } from '@/components/health/LogSleepDialog';
import { LogWaterDialog } from '@/components/health/LogWaterDialog';
import { LogWeightDialog } from '@/components/health/LogWeightDialog';
import { ROUTES } from '@/lib/routes';
import { cn } from '@/lib/utils';

/**
 * Mobile speed-dial. Tap the FAB to fan out four quick actions:
 *   - Start a recorded activity (navigates to /app/activities/record)
 *   - Log water (opens dialog)
 *   - Log weight (opens dialog)
 *   - Log sleep (opens dialog)
 *
 * Hidden on tablet/desktop because the sidebar + page actions already cover
 * the same surface.
 */
export function QuickActionFab() {
    const navigate = useNavigate();
    const [open, setOpen] = useState(false);
    const [waterOpen, setWaterOpen] = useState(false);
    const [weightOpen, setWeightOpen] = useState(false);
    const [sleepOpen, setSleepOpen] = useState(false);

    const closeMenu = () => setOpen(false);

    const actions = [
        {
            id: 'record',
            label: 'Record activity',
            Icon: Play,
            tone: 'bg-primary text-primary-foreground',
            onClick: () => {
                closeMenu();
                navigate(ROUTES.activityRecord);
            },
        },
        {
            id: 'water',
            label: 'Log water',
            Icon: Droplets,
            tone: 'bg-sky-500 text-white',
            onClick: () => {
                closeMenu();
                setWaterOpen(true);
            },
        },
        {
            id: 'weight',
            label: 'Log weight',
            Icon: Scale,
            tone: 'bg-emerald-500 text-white',
            onClick: () => {
                closeMenu();
                setWeightOpen(true);
            },
        },
        {
            id: 'sleep',
            label: 'Log sleep',
            Icon: Moon,
            tone: 'bg-indigo-500 text-white',
            onClick: () => {
                closeMenu();
                setSleepOpen(true);
            },
        },
    ] as const;

    return (
        <>
            {/* Backdrop — dims the page when the dial is open */}
            <AnimatePresence>
                {open && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.18 }}
                        onClick={closeMenu}
                        className="fixed inset-0 z-30 bg-background/60 backdrop-blur-sm sm:hidden"
                    />
                )}
            </AnimatePresence>

            <div className="fixed bottom-6 right-6 z-40 flex flex-col items-end gap-3 sm:hidden">
                <AnimatePresence>
                    {open &&
                        actions.map((action, i) => (
                            <motion.button
                                key={action.id}
                                type="button"
                                initial={{ opacity: 0, y: 16, scale: 0.8 }}
                                animate={{ opacity: 1, y: 0, scale: 1 }}
                                exit={{ opacity: 0, y: 16, scale: 0.8 }}
                                transition={{
                                    duration: 0.18,
                                    delay: i * 0.03,
                                    ease: [0.22, 1, 0.36, 1],
                                }}
                                onClick={action.onClick}
                                className="flex items-center gap-2 rounded-full bg-card pl-4 pr-2 shadow-elevated"
                            >
                                <span className="text-sm font-medium">{action.label}</span>
                                <span
                                    className={cn(
                                        'grid h-10 w-10 place-items-center rounded-full',
                                        action.tone,
                                    )}
                                >
                                    <action.Icon className="h-4 w-4" />
                                </span>
                            </motion.button>
                        ))}
                </AnimatePresence>

                <motion.button
                    type="button"
                    onClick={() => setOpen((v) => !v)}
                    aria-label={open ? 'Close quick actions' : 'Open quick actions'}
                    initial={{ opacity: 0, y: 40 }}
                    animate={{
                        opacity: 1,
                        y: 0,
                        rotate: open ? 45 : 0,
                    }}
                    transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                    className="grid h-14 w-14 place-items-center rounded-full bg-primary text-primary-foreground shadow-glow"
                >
                    {open ? <X className="h-6 w-6" /> : <Plus className="h-6 w-6" />}
                </motion.button>
            </div>

            {/* Controlled dialogs — rendered once at the root so they survive
                the dial closing animation. */}
            <LogWaterDialog open={waterOpen} onOpenChange={setWaterOpen} />
            <LogWeightDialog open={weightOpen} onOpenChange={setWeightOpen} />
            <LogSleepDialog open={sleepOpen} onOpenChange={setSleepOpen} />
        </>
    );
}
