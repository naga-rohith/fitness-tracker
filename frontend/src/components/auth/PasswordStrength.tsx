import { Check, X } from 'lucide-react';
import { cn } from '@/lib/utils';

interface Rule {
  label: string;
  test: (p: string) => boolean;
}

const RULES: Rule[] = [
  { label: '8+ characters', test: (p) => p.length >= 8 },
  { label: 'Uppercase', test: (p) => /[A-Z]/.test(p) },
  { label: 'Lowercase', test: (p) => /[a-z]/.test(p) },
  { label: 'Number', test: (p) => /[0-9]/.test(p) },
  { label: 'Symbol', test: (p) => /[^A-Za-z0-9]/.test(p) },
];

const LEVELS = ['Too weak', 'Weak', 'Fair', 'Good', 'Strong', 'Very strong'] as const;

function levelColor(score: number) {
  if (score <= 1) return 'bg-destructive';
  if (score === 2) return 'bg-amber-500';
  if (score === 3) return 'bg-yellow-500';
  return 'bg-success';
}

export function PasswordStrength({ password }: { password: string }) {
  const results = RULES.map((r) => r.test(password));
  const score = results.filter(Boolean).length; // 0-5

  return (
    <div className="space-y-2">
      <div className="flex gap-1.5">
        {RULES.map((_, i) => (
          <div
            key={i}
            className={cn(
              'h-1.5 flex-1 rounded-full bg-muted transition-colors',
              i < score && levelColor(score),
            )}
          />
        ))}
      </div>
      <div className="flex items-center justify-between text-xs">
        <span
          className={cn(
            'font-medium',
            score <= 1 && 'text-destructive',
            score === 2 && 'text-amber-600',
            score === 3 && 'text-yellow-600',
            score >= 4 && 'text-success',
          )}
        >
          {LEVELS[score]}
        </span>
      </div>
      <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs">
        {RULES.map((rule, i) => {
          const ok = results[i];
          return (
            <span
              key={rule.label}
              className={cn(
                'inline-flex items-center gap-1 transition-colors',
                ok ? 'text-success' : 'text-muted-foreground',
              )}
            >
              {ok ? <Check className="h-3 w-3" /> : <X className="h-3 w-3" />}
              {rule.label}
            </span>
          );
        })}
      </div>
    </div>
  );
}
