import { Link } from 'react-router-dom';
import { ArrowRight, Home } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ROUTES } from '@/lib/routes';
import { useAuthStore } from '@/stores/authStore';

export default function NotFoundPage() {
  const authed = useAuthStore((s) => Boolean(s.accessToken));

  return (
    <div className="relative grid min-h-dvh place-items-center overflow-hidden bg-background px-6 py-16">
      {/* gradient blobs */}
      <div className="pointer-events-none absolute -left-32 top-10 h-72 w-72 rounded-full bg-brand-orange/30 blur-3xl" />
      <div className="pointer-events-none absolute -right-24 bottom-10 h-80 w-80 rounded-full bg-brand-lavender/30 blur-3xl" />

      <div className="relative max-w-lg space-y-8 text-center">
        <p className="text-sm font-semibold uppercase tracking-widest text-primary">
          404 · Page not found
        </p>
        <h1 className="text-balance text-5xl font-bold tracking-tight sm:text-7xl">
          Took a wrong <span className="text-primary">turn</span>?
        </h1>
        <p className="text-balance text-base text-muted-foreground">
          The page you&apos;re looking for has either moved, been deleted, or never
          existed. Let&apos;s get you back on track.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3">
          <Button asChild size="lg">
            <Link to={ROUTES.landing}>
              <Home />
              Back home
            </Link>
          </Button>
          {authed && (
            <Button asChild variant="outline" size="lg">
              <Link to={ROUTES.dashboard}>
                Open dashboard
                <ArrowRight />
              </Link>
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
