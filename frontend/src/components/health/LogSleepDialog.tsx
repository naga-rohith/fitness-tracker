import { useEffect, useMemo, useRef, useState } from 'react';
import { AlertCircle, Calendar, CheckCircle2, Clock, Moon, Sparkles, Sunrise } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { useLogSleep } from '@/hooks/useHealthMutations';
import { cn } from '@/lib/utils';

interface LogSleepDialogProps {
    open?: boolean;
    onOpenChange?: (open: boolean) => void;
    children?: React.ReactNode;
}

/* ----------------------------------------------------------------------------
 * State helpers — we split the previous "datetime-local" field into separate
 * date (YYYY-MM-DD) and time (HH:MM) parts. This is the standard pattern used
 * by Apple Health / Whoop and works consistently across browsers without the
 * messy native datetime-local widget.
 * -------------------------------------------------------------------------- */
interface DateTimeParts {
    date: string; // YYYY-MM-DD
    time: string; // HH:MM (24h)
}

function partsFromDate(d: Date): DateTimeParts {
    const tzOffset = d.getTimezoneOffset() * 60_000;
    const iso = new Date(d.getTime() - tzOffset).toISOString();
    return {
        date: iso.slice(0, 10),
        time: iso.slice(11, 16),
    };
}

function partsToDate(parts: DateTimeParts): Date | null {
    if (!parts.date || !parts.time) return null;
    // Constructing as `YYYY-MM-DDTHH:mm` uses the user's local timezone, which
    // is exactly what we want (the user is logging local sleep times).
    const d = new Date(`${parts.date}T${parts.time}`);
    return Number.isNaN(d.getTime()) ? null : d;
}

function lastNightRange() {
    const end = new Date();
    end.setHours(7, 0, 0, 0);
    const start = new Date(end);
    start.setDate(start.getDate() - 1);
    start.setHours(23, 0, 0, 0);
    return { start: partsFromDate(start), end: partsFromDate(end) };
}

function napRange(hours: number) {
    const end = new Date();
    const start = new Date(end.getTime() - hours * 60 * 60_000);
    return { start: partsFromDate(start), end: partsFromDate(end) };
}

/** Pretty-print a human duration from minutes. */
function fmtDuration(minutes: number) {
    if (minutes <= 0) return '—';
    const h = Math.floor(minutes / 60);
    const m = minutes % 60;
    if (h === 0) return `${m}m`;
    if (m === 0) return `${h}h`;
    return `${h}h ${m}m`;
}

/** Translate a sleep score into a short qualitative label + tone class. */
function scoreLabel(score: number) {
    if (score >= 85) return { label: 'Excellent', tone: 'text-emerald-500' };
    if (score >= 70) return { label: 'Good', tone: 'text-sky-500' };
    if (score >= 50) return { label: 'Fair', tone: 'text-amber-500' };
    return { label: 'Poor', tone: 'text-red-500' };
}

/* ----------------------------------------------------------------------------
 * Atomic picker — a single styled `<input>` (either `date` or `time`) inside
 * a clickable shell. Browsers only open native pickers on direct interaction
 * with the input or an explicit `showPicker()` call, so we wire both.
 * -------------------------------------------------------------------------- */
function PickerField({
    id,
    type,
    value,
    onChange,
    icon,
    placeholder,
}: {
    id: string;
    type: 'date' | 'time';
    value: string;
    onChange: (v: string) => void;
    icon: React.ReactNode;
    placeholder: string;
}) {
    const ref = useRef<HTMLInputElement>(null);
    const open = () => {
        const el = ref.current;
        if (!el) return;
        try {
            el.showPicker?.();
        } catch {
            el.focus();
        }
    };
    return (
        <button
            type="button"
            onClick={open}
            className="group flex w-full items-center gap-2 rounded-lg border border-border bg-card px-3 py-2 text-left transition-colors hover:border-indigo-400/50 hover:bg-indigo-500/5 focus-within:border-indigo-400/70 focus-within:bg-indigo-500/5"
        >
            <span className="text-indigo-400">{icon}</span>
            <input
                ref={ref}
                id={id}
                type={type}
                value={value}
                onChange={(e) => onChange(e.target.value)}
                onClick={open}
                onFocus={open}
                placeholder={placeholder}
                required
                className={cn(
                    'w-full bg-transparent text-sm font-medium tabular-nums outline-none',
                    'dark:[color-scheme:dark]',
                    // Hide the built-in calendar/clock indicator — our icon
                    // serves the same purpose and looks consistent across browsers.
                    '[&::-webkit-calendar-picker-indicator]:hidden',
                    '[&::-webkit-inner-spin-button]:hidden',
                )}
            />
        </button>
    );
}

/* ----------------------------------------------------------------------------
 * Compound field — pairs a label with side-by-side date + time pickers.
 * -------------------------------------------------------------------------- */
function DateTimeField({
    id,
    label,
    icon,
    value,
    onChange,
}: {
    id: string;
    label: string;
    icon: React.ReactNode;
    value: DateTimeParts;
    onChange: (next: DateTimeParts) => void;
}) {
    return (
        <div className="space-y-1.5">
            <Label
                htmlFor={`${id}-date`}
                className="flex items-center gap-1.5 text-xs uppercase tracking-wider text-muted-foreground"
            >
                <span className="text-indigo-400">{icon}</span>
                {label}
            </Label>
            <div className="grid grid-cols-[1.4fr_1fr] gap-2">
                <PickerField
                    id={`${id}-date`}
                    type="date"
                    value={value.date}
                    onChange={(v) => onChange({ ...value, date: v })}
                    icon={<Calendar className="h-4 w-4" />}
                    placeholder="YYYY-MM-DD"
                />
                <PickerField
                    id={`${id}-time`}
                    type="time"
                    value={value.time}
                    onChange={(v) => onChange({ ...value, time: v })}
                    icon={<Clock className="h-4 w-4" />}
                    placeholder="--:--"
                />
            </div>
        </div>
    );
}

/* ----------------------------------------------------------------------------
 * Score selector — 5 quick presets + a slider so users actually fill it in.
 * The old text input was being skipped 90% of the time and that's why the
 * "Avg score" KPI looks empty.
 * -------------------------------------------------------------------------- */
const SCORE_PRESETS = [
    { value: 95, label: '😴', subtitle: 'Excellent' },
    { value: 80, label: '🙂', subtitle: 'Good' },
    { value: 60, label: '😐', subtitle: 'Fair' },
    { value: 40, label: '😩', subtitle: 'Poor' },
] as const;

function ScoreSelector({
    value,
    onChange,
}: {
    value: number | null;
    onChange: (v: number | null) => void;
}) {
    const current = value ?? 0;
    const label = value !== null ? scoreLabel(value) : null;

    return (
        <div className="space-y-3">
            <div className="flex items-center justify-between">
                <Label className="text-xs uppercase tracking-wider text-muted-foreground">
                    Quality score
                </Label>
                {value !== null && label ? (
                    <span className={cn('text-xs font-semibold', label.tone)}>
                        {value}/100 · {label.label}
                    </span>
                ) : (
                    <button
                        type="button"
                        onClick={() => onChange(null)}
                        className="text-[11px] text-muted-foreground"
                    >
                        Optional
                    </button>
                )}
            </div>

            <div className="grid grid-cols-4 gap-2">
                {SCORE_PRESETS.map((p) => {
                    const active = value === p.value;
                    return (
                        <button
                            key={p.value}
                            type="button"
                            onClick={() => onChange(p.value)}
                            className={cn(
                                'flex flex-col items-center gap-0.5 rounded-lg border-2 p-2 transition-all',
                                active
                                    ? 'border-indigo-400 bg-indigo-500/10'
                                    : 'border-border bg-card hover:border-indigo-400/40 hover:bg-indigo-500/5',
                            )}
                        >
                            <span className="text-xl" aria-hidden>
                                {p.label}
                            </span>
                            <span className="text-[10px] font-medium text-muted-foreground">
                                {p.subtitle}
                            </span>
                        </button>
                    );
                })}
            </div>

            <input
                type="range"
                min={0}
                max={100}
                step={5}
                value={current}
                onChange={(e) => onChange(parseInt(e.target.value, 10))}
                className="w-full accent-indigo-400"
            />
        </div>
    );
}

/* ----------------------------------------------------------------------------
 * Main dialog
 * -------------------------------------------------------------------------- */
export function LogSleepDialog({ open, onOpenChange, children }: LogSleepDialogProps) {
    const isControlled = open !== undefined;
    const [internalOpen, setInternalOpen] = useState(false);
    const isOpen = isControlled ? open : internalOpen;
    const setOpen = (next: boolean) => {
        if (!isControlled) setInternalOpen(next);
        onOpenChange?.(next);
    };

    const [startAt, setStartAt] = useState<DateTimeParts>({ date: '', time: '' });
    const [endAt, setEndAt] = useState<DateTimeParts>({ date: '', time: '' });
    const [score, setScore] = useState<number | null>(null);
    const mutation = useLogSleep();

    useEffect(() => {
        if (isOpen) {
            const d = lastNightRange();
            setStartAt(d.start);
            setEndAt(d.end);
            setScore(null);
        }
    }, [isOpen]);

    const startDate = useMemo(() => partsToDate(startAt), [startAt]);
    const endDate = useMemo(() => partsToDate(endAt), [endAt]);
    const durationMin = useMemo(() => {
        if (!startDate || !endDate) return 0;
        const diff = (endDate.getTime() - startDate.getTime()) / 60_000;
        return Math.max(0, Math.round(diff));
    }, [startDate, endDate]);

    const handlePreset = (range: { start: DateTimeParts; end: DateTimeParts }) => {
        setStartAt(range.start);
        setEndAt(range.end);
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!startDate || !endDate) return;
        if (endDate.getTime() <= startDate.getTime()) return;

        await mutation.mutateAsync({
            start_at: startDate.toISOString(),
            end_at: endDate.toISOString(),
            ...(score !== null ? { score } : {}),
        });
        setOpen(false);
    };

    return (
        <Dialog open={isOpen} onOpenChange={setOpen}>
            {children && <DialogTrigger asChild>{children}</DialogTrigger>}
            <DialogContent className="sm:max-w-md">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        <Moon className="h-4 w-4 text-indigo-400" />
                        Log sleep
                    </DialogTitle>
                    <DialogDescription>
                        Pick a quick preset or set your own times. Quality score helps your trends light up.
                    </DialogDescription>
                </DialogHeader>

                <form onSubmit={handleSubmit} className="space-y-4">
                    {/* Quick presets */}
                    <div className="flex flex-wrap gap-2">
                        <PresetChip
                            icon={<Moon className="h-3 w-3" />}
                            label="Last night"
                            sub="11pm → 7am"
                            onClick={() => handlePreset(lastNightRange())}
                        />
                        <PresetChip
                            icon={<Sparkles className="h-3 w-3" />}
                            label="8h ago → now"
                            sub="quick log"
                            onClick={() => handlePreset(napRange(8))}
                        />
                        <PresetChip
                            icon={<Clock className="h-3 w-3" />}
                            label="Nap (1h)"
                            sub="1h ago → now"
                            onClick={() => handlePreset(napRange(1))}
                        />
                    </div>

                    {/* Time inputs — stacked rows so each row gets full width
                     *  for the date+time pair. Looks calmer than 4 tiny fields
                     *  squeezed into 2 columns. */}
                    <div className="space-y-3">
                        <DateTimeField
                            id="start"
                            label="Bedtime"
                            icon={<Moon className="h-3.5 w-3.5" />}
                            value={startAt}
                            onChange={setStartAt}
                        />
                        <DateTimeField
                            id="end"
                            label="Wake time"
                            icon={<Sunrise className="h-3.5 w-3.5" />}
                            value={endAt}
                            onChange={setEndAt}
                        />
                    </div>

                    {/* Sleep summary — confirms exactly what we'll save. Updates
                     *  live as the user adjusts any of the four fields. */}
                    <SleepSummary
                        startDate={startDate}
                        endDate={endDate}
                        durationMin={durationMin}
                    />

                    {/* Score selector */}
                    <ScoreSelector value={score} onChange={setScore} />

                    <DialogFooter className="gap-2">
                        <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
                            Cancel
                        </Button>
                        <Button
                            type="submit"
                            disabled={mutation.isPending || durationMin <= 0}
                            className="bg-indigo-500 text-white hover:bg-indigo-500/90"
                        >
                            {mutation.isPending ? 'Saving…' : 'Save session'}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}

function PresetChip({
    icon,
    label,
    sub,
    onClick,
}: {
    icon: React.ReactNode;
    label: string;
    sub: string;
    onClick: () => void;
}) {
    return (
        <button
            type="button"
            onClick={onClick}
            className="group flex flex-1 items-center gap-2 rounded-lg border border-border bg-card px-2.5 py-2 text-left transition-colors hover:border-indigo-400/40 hover:bg-indigo-500/5"
        >
            <span className="text-indigo-400">{icon}</span>
            <div className="leading-tight">
                <p className="text-xs font-medium">{label}</p>
                <p className="text-[10px] text-muted-foreground">{sub}</p>
            </div>
        </button>
    );
}

/* ----------------------------------------------------------------------------
 * SleepSummary — live, prominent readback of what's about to be saved.
 *
 * Replaces the old subtle pill. Shows:
 *   - Bedtime label (with full local date + time)
 *   - Wake time label
 *   - Resolved duration in the middle with a green "ready to save" check
 * -------------------------------------------------------------------------- */
function SleepSummary({
    startDate,
    endDate,
    durationMin,
}: {
    startDate: Date | null;
    endDate: Date | null;
    durationMin: number;
}) {
    const fmtTime = (d: Date) =>
        d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
    const fmtDay = (d: Date) =>
        d.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' });

    const isValid = startDate !== null && endDate !== null && durationMin > 0;
    const isInvalid = startDate !== null && endDate !== null && endDate.getTime() <= startDate.getTime();

    return (
        <div
            className={cn(
                'overflow-hidden rounded-xl border-2 transition-colors',
                isValid
                    ? 'border-indigo-400/40 bg-indigo-500/10'
                    : isInvalid
                        ? 'border-red-400/50 bg-red-500/10'
                        : 'border-border bg-muted/30',
            )}
        >
            <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 px-3 py-3">
                {/* Bedtime */}
                <div className="space-y-0.5 text-left">
                    <p className="inline-flex items-center gap-1 text-[10px] uppercase tracking-wider text-muted-foreground">
                        <Moon className="h-2.5 w-2.5" /> Bedtime
                    </p>
                    {startDate ? (
                        <>
                            <p className="text-base font-bold leading-tight tabular-nums">
                                {fmtTime(startDate)}
                            </p>
                            <p className="text-[11px] text-muted-foreground">
                                {fmtDay(startDate)}
                            </p>
                        </>
                    ) : (
                        <p className="text-sm text-muted-foreground">—</p>
                    )}
                </div>

                {/* Duration in the middle */}
                <div className="flex flex-col items-center">
                    <div className="flex items-center text-muted-foreground">
                        <span className="h-px w-3 bg-current opacity-50" />
                        <Clock className="h-3 w-3" />
                        <span className="h-px w-3 bg-current opacity-50" />
                    </div>
                    <p
                        className={cn(
                            'mt-0.5 text-xs font-semibold tabular-nums',
                            isValid
                                ? 'text-indigo-500 dark:text-indigo-300'
                                : isInvalid
                                    ? 'text-red-500'
                                    : 'text-muted-foreground',
                        )}
                    >
                        {isInvalid ? 'Invalid' : fmtDuration(durationMin)}
                    </p>
                </div>

                {/* Wake time */}
                <div className="space-y-0.5 text-right">
                    <p className="inline-flex items-center gap-1 text-[10px] uppercase tracking-wider text-muted-foreground">
                        <Sunrise className="h-2.5 w-2.5" /> Wake time
                    </p>
                    {endDate ? (
                        <>
                            <p className="text-base font-bold leading-tight tabular-nums">
                                {fmtTime(endDate)}
                            </p>
                            <p className="text-[11px] text-muted-foreground">
                                {fmtDay(endDate)}
                            </p>
                        </>
                    ) : (
                        <p className="text-sm text-muted-foreground">—</p>
                    )}
                </div>
            </div>

            {/* Status strip — green when ready, red when end ≤ start */}
            <div
                className={cn(
                    'flex items-center justify-center gap-1.5 px-3 py-1.5 text-[11px] font-medium',
                    isValid && 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400',
                    isInvalid && 'bg-red-500/15 text-red-600 dark:text-red-400',
                    !isValid && !isInvalid && 'bg-muted/40 text-muted-foreground',
                )}
            >
                {isValid && (
                    <>
                        <CheckCircle2 className="h-3 w-3" />
                        Ready to save
                    </>
                )}
                {isInvalid && (
                    <>
                        <AlertCircle className="h-3 w-3" />
                        Wake time must be after bedtime
                    </>
                )}
                {!isValid && !isInvalid && <>Pick a bedtime and wake time</>}
            </div>
        </div>
    );
}
