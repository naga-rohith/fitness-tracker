import { Check, Monitor, Moon, Palette as PaletteIcon, Sun } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useThemeStore, type Palette, type ThemeMode } from '@/stores/themeStore';
import { cn } from '@/lib/utils';

const MODES: { value: ThemeMode; label: string; Icon: typeof Sun }[] = [
  { value: 'light', label: 'Light', Icon: Sun },
  { value: 'dark', label: 'Dark', Icon: Moon },
  { value: 'system', label: 'System', Icon: Monitor },
];

const PALETTES: { value: Palette; label: string; swatchClass: string }[] = [
  { value: 'default', label: 'Sunrise Energy', swatchClass: 'bg-[hsl(15,100%,64%)]' },
  { value: 'forest', label: 'Forest', swatchClass: 'bg-[hsl(142,70%,35%)]' },
  { value: 'ocean', label: 'Ocean', swatchClass: 'bg-[hsl(199,90%,45%)]' },
  { value: 'sunset', label: 'Sunset', swatchClass: 'bg-[hsl(330,85%,55%)]' },
];

export function ThemeToggle() {
  const mode = useThemeStore((s) => s.mode);
  const palette = useThemeStore((s) => s.palette);
  const setMode = useThemeStore((s) => s.setMode);
  const setPalette = useThemeStore((s) => s.setPalette);
  const resolvedMode = useThemeStore((s) => s.resolvedMode);

  const ActiveIcon = resolvedMode === 'dark' ? Moon : Sun;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" aria-label="Theme settings">
          <ActiveIcon className="h-5 w-5" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuLabel>Mode</DropdownMenuLabel>
        {MODES.map(({ value, label, Icon }) => (
          <DropdownMenuItem key={value} onClick={() => setMode(value)}>
            <Icon className="h-4 w-4" />
            <span>{label}</span>
            {mode === value && <Check className="ml-auto h-4 w-4 text-primary" />}
          </DropdownMenuItem>
        ))}
        <DropdownMenuSeparator />
        <DropdownMenuLabel className="flex items-center gap-1.5">
          <PaletteIcon className="h-3 w-3" />
          Palette
        </DropdownMenuLabel>
        {PALETTES.map(({ value, label, swatchClass }) => (
          <DropdownMenuItem key={value} onClick={() => setPalette(value)}>
            <span className={cn('h-4 w-4 rounded-full ring-2 ring-offset-1 ring-offset-popover ring-border', swatchClass)} />
            <span>{label}</span>
            {palette === value && <Check className="ml-auto h-4 w-4 text-primary" />}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
