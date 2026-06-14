import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Plus } from 'lucide-react';
import { ROUTES } from '@/lib/routes';

/**
 * Floating action button for mobile only — provides a one-tap path to start a
 * new workout no matter where the user has scrolled to. Hidden on tablet/desktop
 * where the sidebar + topbar make the same action discoverable.
 */
export function QuickActionFab() {
    return (
        <motion.div
            initial={{ opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2, duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
            className="fixed bottom-6 right-6 z-40 sm:hidden"
        >
            <Link
                to={ROUTES.activityRecord}
                aria-label="Start workout"
                className="grid h-14 w-14 place-items-center rounded-full bg-primary text-primary-foreground shadow-glow transition-transform hover:scale-105 active:scale-95"
            >
                <Plus className="h-6 w-6" />
            </Link>
        </motion.div>
    );
}
