import { Outlet, useLocation } from 'react-router-dom';
import { PulseHeartIcon } from './BrandMark';
import { Award, Sparkles, Star } from 'lucide-react';

interface PanelContent {
  headline: string;
  subtitle: string;
  variant?: 'badges' | 'timeline';
}

const PANEL: Record<string, PanelContent> = {
  '/login': {
    headline: 'Welcome back.',
    subtitle: "Your goals are waiting. Let's pick up where you left off.",
    variant: 'badges',
  },
  '/register': {
    headline: 'Start your journey.',
    subtitle: 'Join thousands tracking smarter, training harder, recovering better.',
    variant: 'timeline',
  },
  '/forgot-password': {
    headline: 'No worries.',
    subtitle: "Type your email, we'll send you a reset link.",
    variant: 'badges',
  },
};

export function AuthLayout() {
  const { pathname } = useLocation();
  const content = PANEL[pathname] ?? PANEL['/login'];

  return (
    <div className="grid min-h-dvh lg:grid-cols-2">
      <BrandPanel content={content} />
      <main className="flex items-center justify-center bg-background px-6 py-10 sm:px-12">
        <div className="w-full max-w-md">
          <Outlet />
        </div>
      </main>
    </div>
  );
}

function BrandPanel({ content }: { content: PanelContent }) {
  return (
    <aside className="relative hidden overflow-hidden lg:flex lg:flex-col lg:items-center lg:justify-center lg:p-12">
      {/* Gradient base */}
      <div className="absolute inset-0 bg-gradient-sunrise" />
      {/* Subtle grid */}
      <div
        className="absolute inset-0 opacity-[0.08]"
        style={{
          backgroundImage:
            'linear-gradient(to right, white 1px, transparent 1px), linear-gradient(to bottom, white 1px, transparent 1px)',
          backgroundSize: '40px 40px',
        }}
      />
      {/* Glow orbs */}
      <div className="absolute -left-12 top-1/3 h-40 w-40 rounded-full bg-white/20 blur-3xl" />
      <div className="absolute right-10 top-12 h-32 w-32 rounded-full bg-white/15 blur-3xl" />
      <div className="absolute bottom-10 left-1/3 h-48 w-48 rounded-full bg-white/15 blur-3xl" />

      {/* Heartbeat squiggle */}
      <svg
        viewBox="0 0 600 200"
        className="absolute inset-x-0 bottom-12 mx-auto h-32 w-[80%] text-white/40"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M0 100 L120 100 L160 60 L200 140 L240 40 L280 160 L320 100 L600 100" />
      </svg>

      <div className="relative z-10 flex flex-col items-center gap-8 text-center text-white">
        <div className="flex items-center gap-2">
          <PulseHeartIcon className="h-7 w-7" />
          <span className="text-xl font-bold tracking-tight">Pulse</span>
        </div>
        <div className="space-y-4">
          <h1 className="text-balance text-5xl font-bold leading-tight">{content.headline}</h1>
          <p className="max-w-md text-balance text-base text-white/85">
            {content.subtitle}
          </p>
        </div>

        {content.variant === 'badges' ? <FloatingBadges /> : <JourneyTimeline />}
      </div>
    </aside>
  );
}

function FloatingBadges() {
  const items = [
    { Icon: Star, top: '4.9', bottom: 'stars on app store' },
    { Icon: Award, top: '25+', bottom: 'achievement badges' },
    { Icon: Sparkles, top: '50+', bottom: 'activity types' },
  ];
  return (
    <div className="mt-4 flex gap-4">
      {items.map(({ Icon, top, bottom }) => (
        <div
          key={bottom}
          className="flex w-28 flex-col items-center gap-1 rounded-2xl border border-white/30 bg-white/10 p-4 text-white backdrop-blur-md"
        >
          <Icon className="h-5 w-5 text-white" />
          <span className="text-xl font-bold">{top}</span>
          <span className="text-center text-[11px] uppercase tracking-wider text-white/80">
            {bottom}
          </span>
        </div>
      ))}
    </div>
  );
}

function JourneyTimeline() {
  const steps = [
    { n: 1, label: 'Create account', active: true },
    { n: 2, label: 'Tell us about you' },
    { n: 3, label: 'Set your first goal' },
    { n: 4, label: 'Start tracking' },
  ];
  return (
    <ol className="mt-2 flex flex-col gap-3">
      {steps.map((step) => (
        <li
          key={step.n}
          className="flex items-center gap-3 rounded-full border border-white/30 bg-white/10 py-2 pl-2 pr-5 text-left text-sm backdrop-blur-md"
        >
          <span
            className={`grid h-8 w-8 place-items-center rounded-full text-sm font-semibold ${
              step.active
                ? 'bg-white text-primary'
                : 'border border-white/40 text-white/90'
            }`}
          >
            {step.n}
          </span>
          <span className="font-medium text-white">{step.label}</span>
        </li>
      ))}
    </ol>
  );
}
