import { Link } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ROUTES } from '@/lib/routes';

export default function ForbiddenPage() {
  return (
    <div className="grid min-h-dvh place-items-center bg-background px-6 py-16">
      <div className="max-w-md space-y-6 text-center">
        <div className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-destructive/15 text-destructive">
          <ShieldAlert className="h-8 w-8" />
        </div>
        <h1 className="text-4xl font-bold tracking-tight">403 · Access denied</h1>
        <p className="text-muted-foreground">
          You don&apos;t have permission to view this page. If you think this is a
          mistake, reach out to your administrator.
        </p>
        <Button asChild>
          <Link to={ROUTES.dashboard}>Back to dashboard</Link>
        </Button>
      </div>
    </div>
  );
}
