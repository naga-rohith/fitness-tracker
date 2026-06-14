import { Switch } from '@/components/ui/switch';

export function NotificationToggleRow({
    label,
    description,
    checked,
    onCheckedChange,
    disabled,
}: {
    label: string;
    description?: string;
    checked: boolean;
    onCheckedChange: (checked: boolean) => void;
    disabled?: boolean;
}) {
    return (
        <label
            className={
                disabled
                    ? 'flex cursor-not-allowed items-start justify-between gap-4 rounded-lg border border-border/60 p-4 opacity-60'
                    : 'flex items-start justify-between gap-4 rounded-lg border border-border/60 p-4 transition-colors hover:bg-muted/40'
            }
        >
            <div className="space-y-0.5">
                <p className="text-sm font-medium">{label}</p>
                {description && (
                    <p className="text-xs text-muted-foreground">{description}</p>
                )}
            </div>
            <Switch
                checked={checked}
                onCheckedChange={onCheckedChange}
                disabled={disabled}
            />
        </label>
    );
}
