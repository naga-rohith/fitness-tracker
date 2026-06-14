import { toast } from 'sonner';
import { Button } from '@/components/ui/button';

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4">
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09Z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.99.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84A11 11 0 0 0 12 23Z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.1A6.6 6.6 0 0 1 5.48 12c0-.73.13-1.43.36-2.1V7.07H2.18A11 11 0 0 0 1 12c0 1.77.43 3.45 1.18 4.93l3.66-2.83Z"
      />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.83C6.71 7.31 9.14 5.38 12 5.38Z"
      />
    </svg>
  );
}

function AppleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4 fill-foreground">
      <path d="M16.37 1.43c0 1.14-.46 2.27-1.22 3.05-.83.92-2.18 1.62-3.32 1.55-.13-1.1.42-2.27 1.18-3.05.8-.91 2.21-1.6 3.36-1.55Zm3.61 17.06c-.5 1.16-.74 1.68-1.4 2.7-.92 1.43-2.21 3.21-3.83 3.22-1.43 0-1.8-.94-3.74-.92-1.94 0-2.34.94-3.78.93-1.62-.01-2.84-1.62-3.76-3.04-2.55-3.99-2.82-8.67-1.24-11.16 1.12-1.78 2.88-2.82 4.55-2.82 1.69 0 2.76.93 4.16.93 1.36 0 2.19-.93 4.15-.93 1.49 0 3.07.81 4.2 2.22-3.7 2.03-3.1 7.32.69 8.87Z" />
    </svg>
  );
}

function FacebookIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4">
      <path
        fill="#1877F2"
        d="M24 12a12 12 0 1 0-13.88 11.85v-8.38h-3.05V12h3.05V9.36c0-3 1.79-4.67 4.53-4.67 1.31 0 2.69.23 2.69.23v2.96h-1.52c-1.49 0-1.96.93-1.96 1.88V12h3.33l-.53 3.47h-2.8v8.38A12 12 0 0 0 24 12Z"
      />
    </svg>
  );
}

const PROVIDERS = [
  { name: 'Google', Icon: GoogleIcon },
  { name: 'Apple', Icon: AppleIcon },
  { name: 'Facebook', Icon: FacebookIcon },
] as const;

export function SocialLoginButtons() {
  return (
    <div className="grid grid-cols-3 gap-3">
      {PROVIDERS.map(({ name, Icon }) => (
        <Button
          key={name}
          type="button"
          variant="outline"
          className="h-11 gap-2"
          onClick={() => toast.info(`${name} sign-in coming soon`)}
        >
          <Icon />
          <span className="hidden sm:inline">{name}</span>
        </Button>
      ))}
    </div>
  );
}
