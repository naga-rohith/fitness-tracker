import { Check } from 'lucide-react';
import { Label } from '@/components/ui/label';
import { useThemeStore, type ThemeMode } from '@/stores/themeStore';
import { cn } from '@/lib/utils';

const MODES: { value: ThemeMode; label: string; preview: string }[] = [
    { value: 'light', label: 'Light', preview: 'bg-[hsl(36,100%,97%)]' },
    { value: 'dark', label: 'Dark', preview: 'bg-[hsl(240,11%,6%)]' },
    {
        value: 'system',
        label: 'System',
        preview:
            'bg-gradient-to-r from-[hsl(36,100%,97%)] to-[hsl(240,11%,6%)]',
    },
];

export function ThemeSwatch({
    onChange,
    disabled,
}: {
    onChange?: (mode: ThemeMode) => void;
    disabled?: boolean;
}) {
    const mode = useThemeStore((s) => s.mode);
    const setMode = useThemeStore((s) => s.setMode);

    const handlePick = (value: ThemeMode) => {
        if (disabled) return;
        setMode(value);
        onChange?.(value);
    };

    return (
        <div className="grid gap-3 sm:grid-cols-3">
            {MODES.map((opt) => (
                <button
                    key={opt.value}
                    type="button"
                    disabled={disabled}
                    onClick={() => handlePick(opt.value)}
                    className={cn(
                        'group flex flex-col items-stretch overflow-hidden rounded-xl border-2 text-left transition-all disabled:cursor-not-allowed disabled:opacity-50',
                        mode === opt.value
                            ? 'border-primary shadow-glow-sm'
                            : 'border-border hover:border-primary/40',
                    )}
                >
                    <div className={cn('h-16', opt.preview)} />
                    <div className="flex items-center justify-between p-3">
                        <Label className="cursor-pointer font-medium">{opt.label}</Label>
                        {mode === opt.value && <Check className="h-4 w-4 text-primary" />}
                    </div>
                </button>
            ))}
        </div>
    );
}
