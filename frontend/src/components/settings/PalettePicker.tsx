import { useThemeStore, type Palette } from '@/stores/themeStore';
import { cn } from '@/lib/utils';

interface PaletteOption {
    value: Palette;
    label: string;
    tagline: string;
    swatches: string[];
}

const PALETTES: PaletteOption[] = [
    {
        value: 'default',
        label: 'Sunrise Energy',
        tagline: 'Warm + energetic',
        swatches: [
            'bg-[hsl(36,100%,97%)]',
            'bg-[hsl(240,6%,10%)]',
            'bg-[hsl(15,100%,64%)]',
            'bg-[hsl(142,71%,58%)]',
        ],
    },
    {
        value: 'forest',
        label: 'Forest',
        tagline: 'Calm + grounded',
        swatches: [
            'bg-[hsl(80,30%,97%)]',
            'bg-[hsl(145,30%,12%)]',
            'bg-[hsl(142,70%,35%)]',
            'bg-[hsl(38,92%,50%)]',
        ],
    },
    {
        value: 'ocean',
        label: 'Ocean',
        tagline: 'Cool + focused',
        swatches: [
            'bg-[hsl(200,50%,97%)]',
            'bg-[hsl(215,40%,12%)]',
            'bg-[hsl(199,90%,45%)]',
            'bg-[hsl(174,72%,42%)]',
        ],
    },
    {
        value: 'sunset',
        label: 'Sunset',
        tagline: 'Bold + vibrant',
        swatches: [
            'bg-[hsl(25,80%,97%)]',
            'bg-[hsl(320,30%,12%)]',
            'bg-[hsl(330,85%,55%)]',
            'bg-[hsl(42,100%,55%)]',
        ],
    },
];

export function PalettePicker({
    onChange,
    disabled,
}: {
    onChange?: (palette: Palette) => void;
    disabled?: boolean;
}) {
    const palette = useThemeStore((s) => s.palette);
    const setPalette = useThemeStore((s) => s.setPalette);

    const handlePick = (value: Palette) => {
        if (disabled) return;
        setPalette(value);
        onChange?.(value);
    };

    return (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {PALETTES.map((p) => {
                const active = palette === p.value;
                return (
                    <button
                        key={p.value}
                        type="button"
                        disabled={disabled}
                        onClick={() => handlePick(p.value)}
                        className={cn(
                            'relative flex flex-col items-start gap-3 rounded-xl border-2 p-4 text-left transition-all disabled:cursor-not-allowed disabled:opacity-50',
                            active
                                ? 'border-primary shadow-glow-sm'
                                : 'border-border hover:border-primary/40',
                        )}
                    >
                        {active && (
                            <span className="absolute right-3 top-3 rounded-full bg-primary px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-primary-foreground">
                                Current
                            </span>
                        )}
                        <div className="flex gap-1.5">
                            {p.swatches.map((s, i) => (
                                <span
                                    key={i}
                                    className={cn('h-8 w-8 rounded-md border border-border/60', s)}
                                />
                            ))}
                        </div>
                        <div>
                            <p className="font-semibold">{p.label}</p>
                            <p className="text-xs text-muted-foreground">{p.tagline}</p>
                        </div>
                    </button>
                );
            })}
        </div>
    );
}
