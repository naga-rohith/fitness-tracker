import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  BarChart3,
  Calendar,
  Check,
  Compass,
  Crown,
  Dumbbell,
  Flame,
  Footprints,
  HeartPulse,
  Map,
  Moon,
  PlayCircle,
  Sparkles,
  Star,
  Target,
  Users,
  Utensils,
  Zap,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { FadeIn } from '@/components/motion/FadeIn';
import { StaggerItem, StaggerList } from '@/components/motion/StaggerList';
import { ParallaxSection } from '@/components/motion/ParallaxSection';
import { ROUTES } from '@/lib/routes';
import { cn } from '@/lib/utils';

export default function LandingPage() {
  return (
    <div className="overflow-hidden">
      <HeroSection />
      <LogosSection />
      <FeaturesSection />
      <PromisesSection />
      <HowItWorksSection />
      <TestimonialsSection />
      <PricingSection />
      <FinalCtaSection />
    </div>
  );
}

/* ============================================================
 * 1. HERO
 * ========================================================== */
function HeroSection() {
  return (
    <section className="relative isolate overflow-hidden px-4 pb-24 pt-16 sm:pt-24 lg:px-8 lg:pt-32">
      {/* Background — gradient blobs + dot grid */}
      <div className="pointer-events-none absolute inset-0 -z-10">
        <div
          className="absolute inset-0 opacity-[0.5] [mask-image:radial-gradient(ellipse_at_center,black,transparent_70%)]"
          style={{
            backgroundImage:
              'radial-gradient(circle, hsl(var(--foreground) / 0.06) 1px, transparent 1px)',
            backgroundSize: '32px 32px',
          }}
        />
        <div className="absolute -right-32 -top-20 h-[28rem] w-[28rem] rounded-full bg-brand-orange/40 blur-3xl" />
        <div className="absolute -left-32 bottom-0 h-[24rem] w-[24rem] rounded-full bg-brand-lavender/40 blur-3xl" />
        <div className="absolute right-0 bottom-20 h-[18rem] w-[18rem] rounded-full bg-brand-coral/30 blur-3xl" />
      </div>

      <div className="container">
        <div className="grid items-center gap-12 lg:grid-cols-12 lg:gap-8">
          {/* Left — copy */}
          <div className="lg:col-span-6">
            <FadeIn>
              <Badge variant="success" className="mb-6">
                <Sparkles className="h-3 w-3" />
                NEW · AI-powered insights
              </Badge>
            </FadeIn>
            <FadeIn delay={0.05}>
              <h1 className="text-balance text-5xl font-bold leading-[1.05] tracking-tight sm:text-6xl lg:text-7xl">
                Track every <span className="text-primary">heartbeat</span>, hit every
                goal.
              </h1>
            </FadeIn>
            <FadeIn delay={0.1}>
              <p className="mt-6 max-w-xl text-balance text-lg text-muted-foreground">
                The complete fitness platform for daily habits, real workouts, and
                meaningful progress. Built for athletes, friendly for beginners.
              </p>
            </FadeIn>
            <FadeIn delay={0.15}>
              <div className="mt-8 flex flex-wrap gap-3">
                <Button asChild size="xl" variant="glow">
                  <Link to={ROUTES.register}>
                    Start free today
                    <ArrowRight />
                  </Link>
                </Button>
                <Button size="xl" variant="outline">
                  <PlayCircle />
                  Watch demo
                </Button>
              </div>
            </FadeIn>
            <FadeIn delay={0.2}>
              <p className="mt-10 text-xs font-semibold uppercase tracking-widest text-muted-foreground">
                Trusted by athletes at
              </p>
              <div className="mt-4 flex flex-wrap items-center gap-x-8 gap-y-3 text-base font-bold text-foreground/40">
                <span>GARMIN</span>
                <span>fitbit</span>
                <span>Health</span>
                <span>WHOOP</span>
                <span>Oura</span>
              </div>
            </FadeIn>
          </div>

          {/* Right — Dashboard preview card */}
          <FadeIn delay={0.2} className="lg:col-span-6">
            <HeroPreview />
          </FadeIn>
        </div>
      </div>
    </section>
  );
}

function HeroPreview() {
  return (
    <div className="relative mx-auto max-w-xl lg:ml-auto lg:mr-0">
      <div
        className="rounded-2xl border border-border/60 bg-card p-5 shadow-elevated"
        style={{ transform: 'rotate(2deg)' }}
      >
        <div className="mb-4 flex items-center justify-between">
          <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
            Dashboard preview
          </p>
          <span className="flex gap-1">
            <span className="h-2 w-2 rounded-full bg-destructive/70" />
            <span className="h-2 w-2 rounded-full bg-amber-400" />
            <span className="h-2 w-2 rounded-full bg-success/80" />
          </span>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <PreviewKpi label="Steps" value="8,432" color="text-success" />
          <PreviewKpi label="Calories" value="487" color="text-primary" suffix=" kcal" />
          <PreviewKpi label="Water" value="1.2 L" color="text-brand-lavender" />
          <PreviewKpi label="Sleep" value="7h 12m" color="text-brand-lavender" />
        </div>
        <div className="mt-4 rounded-xl bg-muted/40 p-4">
          <div className="mb-2 flex items-center justify-between text-xs">
            <span className="font-semibold">Weekly steps</span>
            <span className="text-muted-foreground">+12% vs last week</span>
          </div>
          <SparkChart />
          <div className="mt-2 flex justify-between text-[10px] text-muted-foreground">
            {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => (
              <span key={d}>{d}</span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function PreviewKpi({
  label,
  value,
  color,
  suffix = '',
}: {
  label: string;
  value: string;
  color: string;
  suffix?: string;
}) {
  return (
    <div className="rounded-lg border border-border/60 bg-background p-3">
      <p className="text-[10px] uppercase tracking-wider text-muted-foreground">{label}</p>
      <p className={cn('mt-1 text-base font-bold', color)}>
        {value}
        <span className="text-xs font-medium text-muted-foreground">{suffix}</span>
      </p>
    </div>
  );
}

function SparkChart() {
  const points = [12, 35, 28, 60, 48, 75, 92];
  const max = Math.max(...points);
  const w = 220;
  const h = 60;
  const step = w / (points.length - 1);
  const path = points
    .map((v, i) => `${i === 0 ? 'M' : 'L'} ${i * step} ${h - (v / max) * h}`)
    .join(' ');
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="h-14 w-full text-primary">
      <defs>
        <linearGradient id="hero-spark" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="hsl(var(--primary))" stopOpacity="0.35" />
          <stop offset="100%" stopColor="hsl(var(--primary))" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={`${path} L ${w} ${h} L 0 ${h} Z`} fill="url(#hero-spark)" />
      <path d={path} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/* ============================================================
 * 2. LOGOS
 * ========================================================== */
function LogosSection() {
  const items = ['GARMIN', 'fitbit', 'Apple Health', 'WHOOP', 'Polar', 'Oura', 'Coros'];
  return (
    <section className="border-y border-border/40 bg-card/40 py-10">
      <div className="container">
        <p className="text-center text-xs font-semibold uppercase tracking-widest text-muted-foreground">
          Sync seamlessly with the wearables you already love
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-x-10 gap-y-4 text-xl font-bold text-foreground/30">
          {items.map((label) => (
            <span key={label}>{label}</span>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ============================================================
 * 3. FEATURES
 * ========================================================== */
function FeaturesSection() {
  const features = [
    { Icon: Footprints, title: 'Activities', desc: 'Live GPS, route maps, pace, distance — every run, ride, walk.' },
    { Icon: Dumbbell, title: 'Workouts', desc: 'Browse 100+ exercises, log sets, build plans, run sessions.' },
    { Icon: HeartPulse, title: 'Heart-rate zones', desc: '5 zones tuned to YOUR resting + max HR, not generic averages.' },
    { Icon: Moon, title: 'Sleep tracking', desc: 'Total time, score, stages — pulled from any wearable.' },
    { Icon: Utensils, title: 'Nutrition', desc: 'Log meals, hit macros, build a food library that learns.' },
    { Icon: Target, title: 'Goals that adapt', desc: 'Daily, weekly, monthly — with smart progress reminders.' },
    { Icon: Award, title: 'Achievements', desc: '25+ badges across 5 tiers — every milestone celebrated.' },
    { Icon: Users, title: 'Social + coach', desc: 'Friends, challenges, leaderboards. Trainers built-in.' },
  ];

  return (
    <section id="features" className="py-24 sm:py-32">
      <div className="container">
        <SectionHeading
          eyebrow="Everything you need"
          title="One app for every part of fitness."
          subtitle="No more juggling four apps for runs, workouts, sleep, and food. Pulse covers the whole loop — daily habits to peak performance."
        />
        <StaggerList className="mt-16 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {features.map(({ Icon, title, desc }) => (
            <StaggerItem key={title}>
              <div className="group relative h-full overflow-hidden rounded-2xl border border-border/60 bg-card p-6 transition-all hover:-translate-y-1 hover:border-primary/30 hover:shadow-elevated">
                <div className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-500 group-hover:opacity-100">
                  <div className="absolute -right-12 -top-12 h-40 w-40 rounded-full bg-primary/15 blur-2xl" />
                </div>
                <div className="relative">
                  <div className="grid h-10 w-10 place-items-center rounded-lg bg-primary/15 text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 text-base font-semibold">{title}</h3>
                  <p className="mt-2 text-sm text-muted-foreground">{desc}</p>
                </div>
              </div>
            </StaggerItem>
          ))}
        </StaggerList>
      </div>
    </section>
  );
}

/* ============================================================
 * 4. PROMISES (verifiable claims only)
 * ========================================================== */
function PromisesSection() {
  const items = [
    { value: '5', label: 'Heart-rate zones', sub: 'Tuned per user' },
    { value: '25+', label: 'Achievement badges', sub: '5 tiers × 5 categories' },
    { value: '50+', label: 'Activity types', sub: 'Run, ride, swim, climb...' },
    { value: '∞', label: 'Goals supported', sub: 'Daily · Weekly · Monthly' },
  ];
  return (
    <section className="px-4 py-16 lg:px-8">
      <div className="container">
        <div className="relative overflow-hidden rounded-3xl bg-secondary p-10 text-secondary-foreground sm:p-16">
          <div className="pointer-events-none absolute -right-20 -top-20 h-72 w-72 rounded-full bg-brand-orange/30 blur-3xl" />
          <div className="pointer-events-none absolute -left-20 bottom-0 h-72 w-72 rounded-full bg-brand-lavender/30 blur-3xl" />
          <div className="relative grid grid-cols-2 gap-y-10 lg:grid-cols-4 lg:gap-x-8">
            {items.map((it) => (
              <FadeIn key={it.label} className="text-center">
                <p className="text-5xl font-bold tracking-tight text-white sm:text-6xl">
                  <span className="bg-gradient-to-br from-brand-orange to-brand-coral bg-clip-text text-transparent">
                    {it.value}
                  </span>
                </p>
                <p className="mt-2 text-sm font-medium text-white/90">{it.label}</p>
                <p className="text-xs text-white/60">{it.sub}</p>
              </FadeIn>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

/* ============================================================
 * 5. HOW IT WORKS
 * ========================================================== */
function HowItWorksSection() {
  const steps = [
    {
      Icon: Compass,
      title: 'Sign up in 60 seconds',
      desc: 'Email + password, no credit card. Pick your goals and connect any wearable in two taps.',
    },
    {
      Icon: HeartPulse,
      title: 'Track what matters',
      desc: 'Auto-pulls steps, heart rate, sleep. Log workouts and meals with one tap.',
    },
    {
      Icon: BarChart3,
      title: 'See clear progress',
      desc: 'Daily, weekly, monthly trends. Real charts, real numbers — not vanity metrics.',
    },
    {
      Icon: Crown,
      title: 'Hit goals + earn badges',
      desc: 'Smart nudges keep you on track. Celebrate every streak, every PR, every milestone.',
    },
  ];

  return (
    <section id="how" className="py-24 sm:py-32">
      <div className="container">
        <SectionHeading
          eyebrow="How it works"
          title="From sign-up to streak in one afternoon."
          subtitle="Pulse is built to fade into your routine. Setup is fast, tracking is automatic, and progress is visible from day one."
        />
        <div className="mt-16 grid items-start gap-12 lg:grid-cols-2 lg:gap-16">
          <ol className="space-y-6">
            {steps.map((step, i) => (
              <FadeIn key={step.title} delay={i * 0.05}>
                <li className="flex gap-5">
                  <div className="flex flex-col items-center">
                    <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-primary text-lg font-bold text-primary-foreground shadow-glow-sm">
                      {i + 1}
                    </span>
                    {i < steps.length - 1 && (
                      <span className="mt-2 h-12 w-px bg-border" />
                    )}
                  </div>
                  <div className="pt-1">
                    <h3 className="flex items-center gap-2 text-lg font-semibold">
                      <step.Icon className="h-4 w-4 text-primary" />
                      {step.title}
                    </h3>
                    <p className="mt-1 text-sm text-muted-foreground">{step.desc}</p>
                  </div>
                </li>
              </FadeIn>
            ))}
          </ol>
          <ParallaxSection strength={40}>
            <div className="rounded-3xl border border-border/60 bg-card p-6 shadow-elevated">
              <div className="rounded-xl bg-gradient-sunrise p-6 text-white">
                <p className="text-xs font-semibold uppercase tracking-widest">
                  Today&apos;s workout
                </p>
                <h4 className="mt-2 text-2xl font-bold">Upper body strength</h4>
                <p className="mt-1 text-sm text-white/85">45 min · 5 exercises · Moderate</p>
                <div className="mt-6 grid grid-cols-3 gap-3">
                  {[
                    { Icon: Zap, label: 'Energy', value: '420 kcal' },
                    { Icon: Map, label: 'Type', value: 'Strength' },
                    { Icon: Calendar, label: 'Streak', value: '7 days' },
                  ].map(({ Icon, label, value }) => (
                    <div key={label} className="rounded-lg bg-white/15 p-3 backdrop-blur">
                      <Icon className="h-4 w-4 text-white" />
                      <p className="mt-2 text-[10px] uppercase tracking-wider text-white/70">{label}</p>
                      <p className="text-sm font-bold text-white">{value}</p>
                    </div>
                  ))}
                </div>
              </div>
              <ul className="mt-4 space-y-2">
                {[
                  'Bench press · 4 × 8-10',
                  'Pull-ups · 4 × 6-10',
                  'Dumbbell row · 3 × 8-12',
                  'Overhead press · 3 × 8-12',
                  'Bicep curls · 3 × 10-15',
                ].map((row, i) => (
                  <li key={row} className="flex items-center gap-3 rounded-lg border border-border/60 px-3 py-2 text-sm">
                    <span className="text-xs font-semibold text-muted-foreground">{i + 1}</span>
                    <span className="flex-1">{row}</span>
                    <Check className="h-4 w-4 text-success" />
                  </li>
                ))}
              </ul>
            </div>
          </ParallaxSection>
        </div>
      </div>
    </section>
  );
}

/* ============================================================
 * 6. TESTIMONIALS
 * ========================================================== */
function TestimonialsSection() {
  const items = [
    {
      name: 'Priya N.',
      role: 'Marathon runner',
      avatar: 'https://i.pravatar.cc/120?img=47',
      quote:
        '"The HR zones are spot-on. Finally a tracker that doesn\'t treat me like a 40-year-old desk worker."',
    },
    {
      name: 'Marcus T.',
      role: 'Strength coach',
      avatar: 'https://i.pravatar.cc/120?img=12',
      quote:
        '"I build plans for 18 clients in here. The trainer surface is killer — no more spreadsheets."',
    },
    {
      name: 'Anika S.',
      role: 'Wellness consultant',
      avatar: 'https://i.pravatar.cc/120?img=32',
      quote:
        '"Sleep tracking + meal logging + step goals in one place. My old stack was four apps."',
    },
  ];
  return (
    <section className="py-24 sm:py-32">
      <div className="container">
        <SectionHeading
          eyebrow="Loved by"
          title="People who train, coach, and recover."
          subtitle="A platform for serious athletes, working parents starting their journey, and the trainers helping them get there."
        />
        <StaggerList className="mt-16 grid gap-6 md:grid-cols-3">
          {items.map((t) => (
            <StaggerItem key={t.name}>
              <div className="h-full rounded-2xl border border-border/60 bg-card p-6 shadow-soft transition-shadow hover:shadow-elevated">
                <div className="flex gap-1 text-primary">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star key={i} className="h-4 w-4 fill-current" />
                  ))}
                </div>
                <blockquote className="mt-4 text-base text-foreground/90">
                  {t.quote}
                </blockquote>
                <div className="mt-6 flex items-center gap-3">
                  <img
                    src={t.avatar}
                    alt={t.name}
                    width={40}
                    height={40}
                    className="h-10 w-10 rounded-full object-cover"
                  />
                  <div>
                    <p className="text-sm font-semibold">{t.name}</p>
                    <p className="text-xs text-muted-foreground">{t.role}</p>
                  </div>
                </div>
              </div>
            </StaggerItem>
          ))}
        </StaggerList>
      </div>
    </section>
  );
}

/* ============================================================
 * 7. PRICING
 * ========================================================== */
function PricingSection() {
  const tiers = [
    {
      name: 'Free',
      price: '0',
      period: 'forever',
      tagline: 'Get started. No credit card needed.',
      cta: 'Start free',
      features: [
        'Activity & sleep tracking',
        'Up to 3 active goals',
        'Standard achievement badges',
        'Community feed',
      ],
    },
    {
      name: 'Pro',
      price: '8',
      period: 'per month',
      tagline: 'For people serious about progress.',
      cta: 'Start 14-day trial',
      featured: true,
      features: [
        'Everything in Free',
        'Unlimited goals + custom periods',
        'Advanced HR zones + trends',
        'Excel export of every metric',
        'AI-powered insights',
      ],
    },
    {
      name: 'Coach',
      price: '24',
      period: 'per month',
      tagline: 'For trainers managing clients.',
      cta: 'Talk to sales',
      features: [
        'Everything in Pro',
        'Up to 30 clients',
        'Plan builder & assignment',
        'Structured feedback timeline',
        'Client progress dashboards',
      ],
    },
  ];

  return (
    <section id="pricing" className="py-24 sm:py-32">
      <div className="container">
        <SectionHeading
          eyebrow="Pricing"
          title="Simple plans. No surprises."
          subtitle="Start free. Upgrade when you outgrow it. Cancel any time."
        />
        <div className="mt-16 grid items-start gap-6 lg:grid-cols-3">
          {tiers.map((tier) => (
            <FadeIn key={tier.name}>
              <div
                className={cn(
                  'h-full rounded-2xl border bg-card p-8 transition-shadow',
                  tier.featured
                    ? 'relative border-primary shadow-elevated lg:-translate-y-3'
                    : 'border-border/60 hover:shadow-elevated',
                )}
              >
                {tier.featured && (
                  <Badge className="absolute -top-3 left-1/2 -translate-x-1/2">
                    <Flame className="h-3 w-3" />
                    Most popular
                  </Badge>
                )}
                <h3 className="text-lg font-semibold">{tier.name}</h3>
                <p className="mt-1 text-sm text-muted-foreground">{tier.tagline}</p>
                <div className="mt-6 flex items-baseline gap-1">
                  <span className="text-5xl font-bold tracking-tight">${tier.price}</span>
                  <span className="text-sm text-muted-foreground">/ {tier.period}</span>
                </div>
                <Button
                  asChild
                  className="mt-6 w-full"
                  variant={tier.featured ? 'default' : 'outline'}
                  size="lg"
                >
                  <Link to={ROUTES.register}>{tier.cta}</Link>
                </Button>
                <ul className="mt-8 space-y-3 text-sm">
                  {tier.features.map((f) => (
                    <li key={f} className="flex items-start gap-2">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-success" />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </FadeIn>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ============================================================
 * 8. FINAL CTA
 * ========================================================== */
function FinalCtaSection() {
  return (
    <section className="px-4 pb-32 pt-16 lg:px-8">
      <div className="container">
        <div className="relative overflow-hidden rounded-3xl bg-gradient-sunrise p-12 text-center text-white sm:p-16">
          <div className="pointer-events-none absolute inset-0">
            <div className="absolute -left-20 -top-20 h-80 w-80 rounded-full bg-white/15 blur-3xl" />
            <div className="absolute -right-20 -bottom-20 h-80 w-80 rounded-full bg-white/15 blur-3xl" />
          </div>
          <div className="relative space-y-6">
            <h2 className="text-balance text-4xl font-bold leading-tight sm:text-5xl">
              Your fitness story starts today.
            </h2>
            <p className="mx-auto max-w-xl text-balance text-base text-white/85">
              Free forever. Sync your watch in two taps. Cancel any time, your data
              stays yours.
            </p>
            <div className="flex flex-wrap justify-center gap-3">
              <Button
                asChild
                size="xl"
                className="bg-white text-foreground shadow-elevated hover:bg-white/90"
              >
                <Link to={ROUTES.register}>
                  Start free today
                  <ArrowRight />
                </Link>
              </Button>
              <Button
                asChild
                size="xl"
                variant="outline"
                className="border-white/40 bg-white/10 text-white hover:bg-white/20"
              >
                <Link to={ROUTES.login}>Log in</Link>
              </Button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ============================================================
 * Shared section heading
 * ========================================================== */
function SectionHeading({
  eyebrow,
  title,
  subtitle,
}: {
  eyebrow: string;
  title: string;
  subtitle?: string;
}) {
  return (
    <div className="mx-auto max-w-2xl text-center">
      <FadeIn>
        <p className="text-xs font-semibold uppercase tracking-widest text-primary">
          {eyebrow}
        </p>
      </FadeIn>
      <FadeIn delay={0.05}>
        <h2 className="mt-4 text-balance text-4xl font-bold tracking-tight sm:text-5xl">
          {title}
        </h2>
      </FadeIn>
      {subtitle && (
        <FadeIn delay={0.1}>
          <p className="mt-4 text-balance text-base text-muted-foreground sm:text-lg">
            {subtitle}
          </p>
        </FadeIn>
      )}
    </div>
  );
}
