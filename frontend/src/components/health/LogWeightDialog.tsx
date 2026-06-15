import { useEffect, useState } from 'react';
import { Scale } from 'lucide-react';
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
import { useLogWeight } from '@/hooks/useHealthMutations';

interface LogWeightDialogProps {
    /** If provided, the dialog renders without a trigger and is fully
     *  controlled by the parent. Useful when launching from a FAB/menu. */
    open?: boolean;
    onOpenChange?: (open: boolean) => void;
    /** Pre-fill the weight field — handy for quick edits of the last value. */
    defaultWeightKg?: number;
    /** Render a default trigger button (used by tab content). */
    children?: React.ReactNode;
}

export function LogWeightDialog({
    open,
    onOpenChange,
    defaultWeightKg,
    children,
}: LogWeightDialogProps) {
    const isControlled = open !== undefined;
    const [internalOpen, setInternalOpen] = useState(false);
    const isOpen = isControlled ? open : internalOpen;
    const setOpen = (next: boolean) => {
        if (!isControlled) setInternalOpen(next);
        onOpenChange?.(next);
    };

    const [weight, setWeight] = useState<string>('');
    const [bodyFat, setBodyFat] = useState<string>('');
    const mutation = useLogWeight();

    useEffect(() => {
        if (isOpen) {
            setWeight(defaultWeightKg ? String(defaultWeightKg) : '');
            setBodyFat('');
        }
    }, [isOpen, defaultWeightKg]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        const weightKg = parseFloat(weight);
        if (!weightKg || weightKg <= 0) return;

        await mutation.mutateAsync({
            weight_kg: weightKg,
            ...(bodyFat ? { body_fat_pct: parseFloat(bodyFat) } : {}),
        });
        setOpen(false);
    };

    return (
        <Dialog open={isOpen} onOpenChange={setOpen}>
            {children && <DialogTrigger asChild>{children}</DialogTrigger>}
            <DialogContent className="sm:max-w-md">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        <Scale className="h-4 w-4 text-primary" />
                        Log weight
                    </DialogTitle>
                    <DialogDescription>
                        Recording the same day twice updates the existing entry — no duplicates.
                    </DialogDescription>
                </DialogHeader>

                <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="space-y-1.5">
                        <Label htmlFor="weight">Weight (kg)</Label>
                        <Input
                            id="weight"
                            type="number"
                            step="0.1"
                            min="20"
                            max="400"
                            placeholder="72.5"
                            value={weight}
                            onChange={(e) => setWeight(e.target.value)}
                            required
                            autoFocus
                        />
                    </div>
                    <div className="space-y-1.5">
                        <Label htmlFor="bodyFat">Body fat % (optional)</Label>
                        <Input
                            id="bodyFat"
                            type="number"
                            step="0.1"
                            min="3"
                            max="60"
                            placeholder="18.5"
                            value={bodyFat}
                            onChange={(e) => setBodyFat(e.target.value)}
                        />
                    </div>

                    <DialogFooter className="gap-2">
                        <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
                            Cancel
                        </Button>
                        <Button type="submit" disabled={mutation.isPending || !weight}>
                            {mutation.isPending ? 'Saving…' : 'Save'}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}
