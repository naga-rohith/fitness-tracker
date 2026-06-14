import { useEffect, useRef, useState } from 'react';
import { Loader2, Trash2, Upload } from 'lucide-react';
import { toast } from 'sonner';
import { useQueryClient } from '@tanstack/react-query';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { usersApi } from '@/lib/api/users.api';
import { QUERY_KEYS } from '@/lib/queryClient';
import { useAuthStore } from '@/stores/authStore';
import { getInitials } from '@/lib/utils';

const MAX_BYTES = 2 * 1024 * 1024;

function fileToDataUrl(file: File): Promise<string> {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result as string);
        reader.onerror = () => reject(reader.error);
        reader.readAsDataURL(file);
    });
}

export function ImageUploadDialog({
    open,
    onOpenChange,
    currentImage,
    displayName,
}: {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    currentImage: string | null;
    displayName: string;
}) {
    const inputRef = useRef<HTMLInputElement>(null);
    const setProfile = useAuthStore((s) => s.setProfile);
    const queryClient = useQueryClient();

    const [preview, setPreview] = useState<string | null>(currentImage);
    const [busy, setBusy] = useState(false);

    // The user has unsaved changes whenever preview differs from the stored
    // image. That covers both "I picked a new photo" AND "I removed mine".
    const hasChanges = preview !== currentImage;
    const isRemoving = currentImage !== null && preview === null;

    // If the parent's `currentImage` updates (e.g. after the user saved or
    // they reopen the dialog), reset the local preview to match.
    useEffect(() => {
        setPreview(currentImage);
    }, [currentImage]);

    const handlePick = async (e: React.ChangeEvent<HTMLInputElement>) => {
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
            const dataUrl = await fileToDataUrl(file);
            setPreview(dataUrl);
        } finally {
            if (inputRef.current) inputRef.current.value = '';
        }
    };

    const handleSave = async () => {
        if (!hasChanges) return;
        setBusy(true);
        try {
            const updated = await usersApi.uploadProfileImage(preview);
            setProfile(updated);
            queryClient.setQueryData(QUERY_KEYS.me, updated);
            toast.success(isRemoving ? 'Profile photo removed.' : 'Profile photo updated.');
            onOpenChange(false);
        } catch {
            toast.error(
                isRemoving
                    ? "Couldn't remove your photo. Try again."
                    : "Couldn't upload your photo. Try again.",
            );
        } finally {
            setBusy(false);
        }
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Update profile photo</DialogTitle>
                    <DialogDescription>
                        Choose a PNG or JPG up to 2 MB. Square images look best.
                    </DialogDescription>
                </DialogHeader>

                <div className="flex flex-col items-center gap-4 py-4">
                    <Avatar className="h-32 w-32 border-4 border-background shadow-elevated">
                        {preview ? <AvatarImage src={preview} alt={displayName} /> : null}
                        <AvatarFallback className="bg-primary/20 text-3xl text-primary">
                            {getInitials(displayName)}
                        </AvatarFallback>
                    </Avatar>
                    <div className="flex gap-2">
                        <Button
                            variant="outline"
                            onClick={() => inputRef.current?.click()}
                            disabled={busy}
                        >
                            <Upload className="h-4 w-4" />
                            Choose file
                        </Button>
                        {preview && (
                            <Button
                                variant="ghost"
                                onClick={() => setPreview(null)}
                                disabled={busy}
                                className="text-destructive hover:text-destructive"
                            >
                                <Trash2 className="h-4 w-4" />
                                Remove
                            </Button>
                        )}
                    </div>
                </div>

                <input
                    ref={inputRef}
                    type="file"
                    accept="image/*"
                    className="sr-only"
                    onChange={handlePick}
                />

                <DialogFooter>
                    <Button variant="outline" onClick={() => onOpenChange(false)} disabled={busy}>
                        Cancel
                    </Button>
                    <Button
                        onClick={handleSave}
                        disabled={!hasChanges || busy}
                        variant={isRemoving ? 'destructive' : 'default'}
                    >
                        {busy ? (
                            <>
                                <Loader2 className="h-4 w-4 animate-spin" />
                                {isRemoving ? 'Removing...' : 'Saving...'}
                            </>
                        ) : isRemoving ? (
                            'Remove photo'
                        ) : (
                            'Save photo'
                        )}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
