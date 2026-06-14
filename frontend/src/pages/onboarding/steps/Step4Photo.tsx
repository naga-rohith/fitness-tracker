import { useRef, useState } from 'react';
import { useFormContext, useWatch } from 'react-hook-form';
import { Camera, Trash2, Upload } from 'lucide-react';
import { toast } from 'sonner';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { getInitials } from '@/lib/utils';
import { useAuthStore } from '@/stores/authStore';
import type { OnboardingFormValues } from '../onboarding-schema';

const MAX_BYTES = 2 * 1024 * 1024; // 2MB cap (backend accepts up to ~2MB JSON)

function fileToDataUrl(file: File): Promise<string> {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result as string);
        reader.onerror = () => reject(reader.error);
        reader.readAsDataURL(file);
    });
}

export function Step4Photo() {
    const { setValue, control } = useFormContext<OnboardingFormValues>();
    const user = useAuthStore((s) => s.user);
    const inputRef = useRef<HTMLInputElement>(null);
    const [busy, setBusy] = useState(false);

    const image = useWatch({ control, name: 'profile_image' });
    const displayName = user?.name ?? 'You';

    const handlePickFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        if (!file.type.startsWith('image/')) {
            toast.error('Please choose an image file.');
            return;
        }
        if (file.size > MAX_BYTES) {
            toast.error('Image must be under 2 MB.');
            return;
        }

        try {
            setBusy(true);
            const dataUrl = await fileToDataUrl(file);
            setValue('profile_image', dataUrl, { shouldDirty: true });
        } catch {
            toast.error("Couldn't read that file. Try another one.");
        } finally {
            setBusy(false);
            if (inputRef.current) inputRef.current.value = '';
        }
    };

    const handleRemove = () => {
        setValue('profile_image', undefined, { shouldDirty: true });
    };

    return (
        <div className="space-y-6">
            <div className="flex flex-col items-center gap-4">
                <div className="relative">
                    <Avatar className="h-32 w-32 border-4 border-background shadow-elevated">
                        {image ? <AvatarImage src={image} alt={displayName} /> : null}
                        <AvatarFallback className="bg-primary/20 text-3xl text-primary">
                            {getInitials(displayName)}
                        </AvatarFallback>
                    </Avatar>
                    <button
                        type="button"
                        onClick={() => inputRef.current?.click()}
                        disabled={busy}
                        className="absolute bottom-0 right-0 grid h-10 w-10 place-items-center rounded-full bg-primary text-primary-foreground shadow-elevated transition-transform hover:scale-110 disabled:opacity-50"
                        aria-label="Upload photo"
                    >
                        <Camera className="h-4 w-4" />
                    </button>
                </div>

                <p className="text-sm text-muted-foreground">PNG or JPG, up to 2 MB</p>
            </div>

            <input
                ref={inputRef}
                type="file"
                accept="image/*"
                className="sr-only"
                onChange={handlePickFile}
            />

            <div className="flex gap-2">
                <Button
                    type="button"
                    variant="outline"
                    className="flex-1"
                    onClick={() => inputRef.current?.click()}
                    disabled={busy}
                >
                    <Upload className="h-4 w-4" />
                    {image ? 'Change photo' : 'Choose photo'}
                </Button>
                {image && (
                    <Button
                        type="button"
                        variant="ghost"
                        className="text-destructive hover:text-destructive"
                        onClick={handleRemove}
                    >
                        <Trash2 className="h-4 w-4" />
                        Remove
                    </Button>
                )}
            </div>
        </div>
    );
}
