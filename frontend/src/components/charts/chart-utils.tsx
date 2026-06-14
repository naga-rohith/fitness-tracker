import { Card } from '@/components/ui/card';

/** Compact wrapper used by every chart card. Keeps padding + tooltip styles
 *  consistent across the dashboard. */
export function ChartCard({
    children,
    className,
}: {
    children: React.ReactNode;
    className?: string;
}) {
    return (
        <Card className={className}>
            <div className="p-5">{children}</div>
        </Card>
    );
}

/** Recharts tooltip body styled with our tokens. */
export function ChartTooltipContent({
    label,
    items,
}: {
    label?: string | number;
    items: Array<{ label: string; value: string | number; color: string }>;
}) {
    return (
        <div className="rounded-lg border border-border bg-background p-2 shadow-elevated">
            {label && <p className="mb-1 text-[10px] uppercase tracking-wider text-muted-foreground">{label}</p>}
            {items.map((item) => (
                <div key={item.label} className="flex items-center justify-between gap-3 text-xs">
                    <span className="flex items-center gap-1.5">
                        <span
                            className="h-2 w-2 rounded-full"
                            style={{ backgroundColor: item.color }}
                        />
                        {item.label}
                    </span>
                    <span className="font-semibold">{item.value}</span>
                </div>
            ))}
        </div>
    );
}

/** Empty / "no data yet" centered state used inside chart cards. */
export function ChartEmpty({
    title = 'No data yet',
    hint = 'Log your first workout to see this chart come alive.',
}: {
    title?: string;
    hint?: string;
}) {
    return (
        <div className="grid place-items-center px-4 py-10 text-center">
            <div className="space-y-1">
                <p className="text-sm font-medium">{title}</p>
                <p className="text-xs text-muted-foreground">{hint}</p>
            </div>
        </div>
    );
}

/** Format a YYYY-MM-DD string into a short label for the X axis. */
export function formatDayLabel(date: string) {
    const d = new Date(date);
    if (Number.isNaN(d.getTime())) return date;
    return d.toLocaleDateString(undefined, { weekday: 'short' });
}
