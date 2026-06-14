import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';

export function SectionHeader({
    title,
    description,
    actionLabel,
    actionTo,
    actionOnClick,
    className,
}: {
    title: string;
    description?: string;
    actionLabel?: string;
    actionTo?: string;
    actionOnClick?: () => void;
    className?: string;
}) {
    const action =
        actionLabel && actionTo ? (
            <Link
                to={actionTo}
                className="inline-flex items-center gap-0.5 text-sm font-semibold text-primary hover:underline"
            >
                {actionLabel}
                <ChevronRight className="h-4 w-4" />
            </Link>
        ) : actionLabel && actionOnClick ? (
            <button
                type="button"
                onClick={actionOnClick}
                className="inline-flex items-center gap-0.5 text-sm font-semibold text-primary hover:underline"
            >
                {actionLabel}
                <ChevronRight className="h-4 w-4" />
            </button>
        ) : null;

    return (
        <div className={cn('flex items-end justify-between gap-4', className)}>
            <div>
                <h2 className="text-lg font-bold tracking-tight">{title}</h2>
                {description && (
                    <p className="mt-0.5 text-sm text-muted-foreground">{description}</p>
                )}
            </div>
            {action}
        </div>
    );
}
