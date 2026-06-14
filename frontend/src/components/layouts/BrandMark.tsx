import { cn } from '@/lib/utils';

export function PulseHeartIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={cn('h-6 w-6', className)}
      aria-hidden="true"
    >
      <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.29 1.51 4.04 3 5.5l7 7Z" />
      <path d="M3.22 12h6.78l2-3 2 6 2-3h4" />
    </svg>
  );
}

export function BrandMark({
  className,
  iconClassName,
  textClassName,
}: {
  className?: string;
  iconClassName?: string;
  textClassName?: string;
}) {
  return (
    <span className={cn('inline-flex items-center gap-2', className)}>
      <PulseHeartIcon className={cn('h-6 w-6 text-primary', iconClassName)} />
      <span
        className={cn(
          'text-lg font-bold tracking-tight text-foreground',
          textClassName,
        )}
      >
        Pulse
      </span>
    </span>
  );
}
