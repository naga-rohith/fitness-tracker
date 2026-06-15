import { useState } from 'react';
import { Droplets } from 'lucide-react';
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
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useLogWater } from '@/hooks/useHealthMutations';
import { cn } from '@/lib/utils';

interface LogWaterDialogProps {
    open?: boolean;
    onOpenChange?: (open: boolean) => void;
    /** YYYY-MM-DD — defaults to today. */
    date?: string;
    children?: React.ReactNode;
}

const QUICK_AMOUNTS = [
    { ml: 250, label: '1 glass', subtitle: '250 ml' },
    { ml: 500, label: '1 bottle', subtitle: '500 ml' },
    { ml: 750, label: 'Large bottle', subtitle: '750 ml' },
] as const;

export function LogWaterDialog({
    open,
    onOpenChange,
    date,
    children,
}: LogWaterDialogProps) {
    const isControlled = open !== undefined;
    const [internalOpen, setInternalOpen] = useState(false);
    const isOpen = isControlled ? open : internalOpen;
    const setOpen = (next: boolean) => {
        if (!isControlled) setInternalOpen(next);
        onOpenChange?.(next);
    };

    const [selected, setSelected] = useState<number>(250);
    const [custom, setCustom] = useState<string>('');
    const mutation = useLogWater();

    const submit = async (ml: number) => {
        if (!ml || ml <= 0) return;
        await mutation.mutateAsync({
            date: date ?? new Date().toISOString().split('T')[0]!,
            ml,
        });
        setOpen(false);
    };

    const handleQuickAdd = (ml: number) => {
        setSelected(ml);
        void submit(ml);
    };

    const handleCustomSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        const ml = parseInt(custom, 10);
        if (!Number.isFinite(ml)) return;
        void submit(ml);
    };

    return (
        <Dialog open={isOpen} onOpenChange={setOpen}>
            {children && <DialogTrigger asChild>{children}</DialogTrigger>}
            <DialogContent className="sm:max-w-md">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        <Droplets className="h-4 w-4 text-sky-500" />
                        Log water
                    </DialogTitle>
                    <DialogDescription>
                        Multiple entries the same day add up to your daily total.
                    </DialogDescription>
                </DialogHeader>

                <div className="space-y-4">
                    <div className="grid grid-cols-3 gap-2">
                        {QUICK_AMOUNTS.map((q) => (
                            <button
                                key={q.ml}
                                type="button"
                                onClick={() => handleQuickAdd(q.ml)}
                                disabled={mutation.isPending}
                                className={cn(
                                    'flex flex-col items-center gap-1 rounded-xl border-2 p-3 text-center transition-all hover:border-sky-500/40 hover:bg-sky-500/5',
                                    selected === q.ml ? 'border-sky-500 bg-sky-500/10' : 'border-border bg-card',
                                )}
                            >
                                <Droplets className="h-5 w-5 text-sky-500" />
                                <span className="text-sm font-semibold">{q.label}</span>
                                <span className="text-xs text-muted-foreground">{q.subtitle}</span>
                            </button>
                        ))}
                    </div>

                    <div className="relative">
                        <div className="absolute inset-0 flex items-center">
                            <span className="w-full border-t border-border" />
                        </div>
                        <div className="relative flex justify-center text-xs">
                            <span className="bg-background px-2 text-muted-foreground">
                                or enter a custom amount
                            </span>
                        </div>
                    </div>

                    <form onSubmit={handleCustomSubmit} className="space-y-3">
                        <div className="space-y-1.5">
                            <Label htmlFor="custom">Amount (ml)</Label>
                            <Input
                                id="custom"
                                type="number"
                                min="1"
                                max="5000"
                                placeholder="e.g. 300"
                                value={custom}
                                onChange={(e) => setCustom(e.target.value)}
                            />
                        </div>
                        <DialogFooter className="gap-2">
                            <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
                                Close
                            </Button>
                            <Button type="submit" disabled={mutation.isPending || !custom}>
                                {mutation.isPending ? 'Saving…' : 'Add custom'}
                            </Button>
                        </DialogFooter>
                    </form>
                </div>
            </DialogContent>
        </Dialog>
    );
}
