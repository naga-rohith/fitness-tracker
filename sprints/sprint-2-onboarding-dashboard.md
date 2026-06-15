# Sprint 2 — Onboarding + Dashboard + Profile + Settings

> **Theme:** First-time-user flow + the heart of the app: a beautiful,
> data-rich Dashboard with role-aware widgets, a complete Profile, and a
> Settings page that proves the theming system works end-to-end.

**Duration:** ~1 week
**Milestone:** M2 — Real data flowing

---

## §0 — Backend Audit (Day 0, both members, ~45 min)

| Endpoint | Body / Query | Returns (`data`) | Status |
|---|---|---|---|
| `POST /api/users/onboarding` (Bearer) | `{ dob, sex, height_cm, weight_kg, resting_hr?, max_hr?, timezone?, profile_image?, profile_visibility? }` | `{ profile }` (full row) | ✅ |
| `PATCH /api/users/me` (Bearer) | partial profile | `{ profile }` | ✅ |
| `POST /api/users/me/image` (Bearer) | `{ profile_image }` (URL or base64) | `{ profile }` | ✅ |
| `GET /api/users/me` (Bearer) | — | `{ profile }` | ✅ |
| `GET /api/health/dashboard?date=YYYY-MM-DD` | — | `{ dashboard: { date, water_ml, current_weight, steps, calories_burned, sleep } }` | ✅ |
| `GET /api/health/trends?period=today\|week\|month\|year&date?` | — | `{ period, dataPoints[] }` | ✅ |
| `GET /api/health/hr-zones` | — | `{ max_hr, resting_hr, zones: { zone1..zone5: { name, min, max } } }` | ✅ |
| `GET /api/goals` | — | `{ goals: GoalProgress[] }` | ✅ |
| `GET /api/notifications/unread-count` | — | `{ count }` | ✅ |
| `GET /api/integrations/providers` | — | `{ providers: [...] }` | ✅ |
| `POST /api/integrations/mock-connect` | `{ provider }` | `{ connection }` | ✅ |
| `POST /api/integrations/simulate-hour` | — | `{ telemetry }` | ✅ (drives demo data) |
| `GET /api/users/me/preferences` | — | `{ preferences: { theme, palette, units, notification_prefs } }` | ❌ Member A backend task |
| `PATCH /api/users/me/preferences` | partial preferences | `{ preferences }` | ❌ Member A backend task |
| `GET /api/trainer/dashboard-summary` (TRAINER+/PROVIDER+/ADMIN) | — | `{ active_clients, pending_requests, awaiting_feedback }` | ❌ Member B backend task |
| `GET /api/admin/dashboard-summary` (ADMIN) | — | `{ total_users, active_users_7d, total_activities, recent_signups[] }` | ❌ Member B backend task |

> Note: persisting theme/palette client-side via `localStorage` is fine
> for v1, but the user's preferences should round-trip the backend so
> they follow the user across devices.

---

## Member A — Onboarding + Profile + Settings + Preferences API

### A · Backend tasks

#### A-BE-1 — `user_preferences` table + endpoints

1. **Migration** `backend/migrations/007_user_preferences.sql`:
   ```sql
   CREATE TABLE IF NOT EXISTS user_preferences (
     user_id            UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
     theme              VARCHAR(10)  NOT NULL DEFAULT 'system'
                        CHECK (theme IN ('light','dark','system')),
     palette            VARCHAR(20)  NOT NULL DEFAULT 'default'
                        CHECK (palette IN ('default','forest','ocean','sunset')),
     units              VARCHAR(10)  NOT NULL DEFAULT 'METRIC'
                        CHECK (units IN ('METRIC','IMPERIAL')),
     notification_prefs JSONB        NOT NULL DEFAULT '{}'::jsonb,
     updated_at         TIMESTAMPTZ  NOT NULL DEFAULT NOW()
   );
   ```
2. **Model** `backend/src/models/preferenceModel.ts` — `getPreferences(userId)`,
   `upsertPreferences(userId, partial)`.
3. **Schema** `backend/src/schemas/preference.schema.ts` (Zod) — partial
   update validation.
4. **Controller** `backend/src/controllers/preferenceController.ts` —
   `getMyPreferences`, `updateMyPreferences`. Auto-create row on first
   GET if missing.
5. **Routes** added to `userRoutes.ts`:
   ```
   GET   /api/users/me/preferences
   PATCH /api/users/me/preferences
   ```
6. **Docs** added to `backend/README.md`.

### A · Frontend tasks

#### A-FE-1 — Force-onboarding gate
Extend `<ProtectedRoute>` (or add `<OnboardingGate>` wrapper). If
`profile.dob`, `sex`, `height_cm`, or `weight_kg` is `null`, push
`/onboarding`. Use `isOnboardingComplete()` from `useProfile`.

#### A-FE-2 — Onboarding wizard
`frontend/src/pages/onboarding/OnboardingFlow.tsx`. Animated 4-step
stepper using Framer Motion `layoutId` for the active dot.

| Step | Fields (Zod schema) | Notes |
|---|---|---|
| 1 — Welcome / Basics | `dob` (date), `sex` enum | Date picker, radio group |
| 2 — Body | `height_cm` (50–272), `weight_kg` (20–500) | Slider + numeric toggle, live BMI |
| 3 — Activity | `resting_hr?` (30–110), `max_hr?` (100–230), `timezone` | "Estimate from age" button computes `220 − age` |
| 4 — Photo | `profile_image?` (file → base64) | "Skip for now" allowed |

On final submit:
1. `POST /api/users/onboarding` with all collected fields.
2. If step 4 has an image, `POST /api/users/me/image`.
3. Invalidate `['users','me']` so the layout refetches.
4. Toast and `navigate('/app/dashboard')`.

Backward navigation always allowed; form state preserved via shared
`useForm` context. Confirmation modal if user closes mid-flow.

#### A-FE-3 — Profile page
`frontend/src/pages/app/ProfilePage.tsx`. Two-tab layout:

- **Overview** — large avatar, name, role badge, member-since, stats
  card (workouts, friends, achievements, streak — pulled from
  `/users/me`, `/achievements/me`, `/social/friends`).
- **Edit** — form to update `dob/sex/height_cm/weight_kg/
  resting_hr/max_hr/timezone/profile_visibility` →
  `PATCH /api/users/me`.
- Floating Camera icon over the avatar opens an upload dialog →
  `POST /api/users/me/image`.

#### A-FE-4 — Settings page
`frontend/src/pages/app/SettingsPage.tsx`. Vertical tabs on `lg+`,
accordion on mobile.

1. **Appearance** — theme (radio: light/dark/system), palette picker
   (4 swatches), font scale (S/M/L). Round-trips
   `GET/PATCH /api/users/me/preferences` (A-BE-1) and mirrors
   `themeStore` so the UI updates instantly.
2. **Notifications** — toggle per `NotificationType`. Persisted into
   `notification_prefs` JSONB.
3. **Privacy** — `profile_visibility` (`PUBLIC/FRIENDS/PRIVATE`) →
   `PATCH /api/users/me`.
4. **Account** — email (read-only), connected providers from
   `GET /api/integrations/providers`, "Connect mock device" button
   (`POST /api/integrations/mock-connect`).
5. **Danger zone** — sign out everywhere (calls
   `POST /api/auth/logout`), delete account (modal warning, no
   backend yet — flag for Sprint 5).

#### A-FE-5 — Reusable settings primitives
`frontend/src/components/settings/`:
- `<ThemeSwatch />` — radio + mini-preview.
- `<PalettePicker />` — 4 swatch tiles, click → applies + persists.
- `<NotificationToggleRow />` — label + switch + helper text.
- `<DangerCard />` — destructive-toned card wrapper.

### A · Acceptance checklist

- [ ] BE migration `007` runs cleanly via `npm run migrate`.
- [ ] Preferences round-trip the backend (open in two tabs, change
      palette, refresh — both reflect the change).
- [ ] Brand-new user is forced to `/onboarding` after register/login.
- [ ] Each onboarding step blocks "Next" until its Zod schema passes.
- [ ] Submitting onboarding hydrates the profile and routes to
      dashboard.
- [ ] Profile image upload accepts both URL and base64.
- [ ] Theme + palette switch in Settings instantly re-themes the app.
- [ ] All forms accessible & DoD-clean.

---

## Member B — Dashboard + charts + role-aware summary APIs

### B · Backend tasks

#### B-BE-1 — `GET /api/trainer/dashboard-summary`
Add to `trainerRoutes.ts`, gated `requireRole(['TRAINER','PROVIDER','ADMIN'])`.
Returns:
```ts
{
  active_clients: number;
  pending_requests: number;
  awaiting_feedback: number;          // clients with no feedback in 14d
  recent_clients: Array<{ id, name, last_activity_at }>;  // up to 5
}
```
Implement in `trainerController.dashboardSummary` reusing the existing
`professional_connections` queries.

#### B-BE-2 — `GET /api/admin/dashboard-summary`
Create `backend/src/routes/adminRoutes.ts` (mounted at `/api/admin` in
`app.ts`). Gated `requireRole(['ADMIN'])`. Returns:
```ts
{
  total_users: number;
  active_users_7d: number;            // users with any audit_log in 7d
  total_activities: number;
  recent_signups: Array<{ id, name, created_at }>;  // last 5
  audit_event_count_24h: number;
}
```
Compute via `pool.query` against `users`, `activities`, `audit_logs`.

> Both summary endpoints are read-only aggregates; don't add caching
> yet — in-memory PG is fast enough for the sprint.

### B · Frontend tasks

#### B-FE-1 — Dashboard shell
`frontend/src/pages/app/DashboardPage.tsx`. Top hero strip with
time-aware greeting + 4 KPI tiles + start workout CTA. Uses real data
from §0:

| Widget | Endpoint |
|---|---|
| KPI tiles (steps, kcal, water, sleep) | `GET /health/dashboard` |
| Weekly chart | `GET /health/trends?period=week` |
| Goals list | `GET /goals` |
| HR Zones card | `GET /health/hr-zones` |
| Recent activities | `GET /activities?page=1` |

Every widget has skeleton + empty + error state. Empty states have a
CTA back to the page that creates that data.

#### B-FE-2 — `<MetricCard>` primitive
`frontend/src/components/dashboard/MetricCard.tsx`. Props: `title`,
`value`, `unit`, `delta`, `deltaTone`, `sparkline?`, `icon`, `loading`.
Animates value count-up on mount via `<AnimatedNumber>`. Click →
drills to relevant page.

#### B-FE-3 — Chart cards (Recharts)
`frontend/src/components/charts/`:

1. `<StepsLineChart period data />` — smooth line, gradient area, dot
   on hover.
2. `<CaloriesBarChart period data />` — stacked active + resting.
3. `<ActivityTypeDonut data />` — % per activity type.
4. `<HrZonesStrip zones data />` — 5 horizontal bars (Z1 mint → Z5
   destructive). Reuse the `<HrZonesCard>` shape from Sprint 1's
   dashboard placeholder.
5. `<GoalProgressRings goals />` — `react-circular-progressbar`.
6. `<SleepAreaChart data />` — area duration + line score (dual axis).

All charts:
- Skeleton card on load.
- Empty state with CTA.
- Theme tokens only (no hex literals).
- `aria-label` describing the metric + period.

#### B-FE-4 — Trends API hook
`frontend/src/hooks/useHealthTrends.ts` wrapping
`GET /api/health/trends`. Memoise the recharts-friendly dataset.
Period switcher updates query key.

#### B-FE-5 — Role-aware variants
- If `user.role` is `TRAINER` or `PROVIDER`: prepend a "Your clients"
  block populated from `GET /api/trainer/dashboard-summary` (B-BE-1).
  3 client cards + "View all" link.
- If `user.role === 'ADMIN'`: prepend an "Admin overview" strip from
  `GET /api/admin/dashboard-summary` (B-BE-2).

Use `frontend/src/lib/permissions.ts` (extend) — no inline `if (role
=== …)` chains.

#### B-FE-6 — Quick-action FAB (mobile)
Floating action button bottom-right at `< md`:
- "Start activity" → `/app/activities/record`
- "Log weight / water / sleep" → opens the corresponding dialog from
  Sprint 3 (stub for now)
- "Set goal" → `/app/goals` (or quick-create dialog when Sprint 4 lands)

#### B-FE-7 — Excel export utility (early to unblock Sprint 3)
`frontend/src/hooks/useExportToExcel.ts` — lazy-imports `xlsx`. Used
by Sprint 3's lists + "Export this week" button on the dashboard
trends card.

#### B-FE-8 — Loading + empty layouts
Full-page dashboard skeleton matching the grid. First-day empty state:
"No data yet — let's record your first workout."

### B · Acceptance checklist

- [ ] BE-B-1 + BE-B-2 endpoints merged with Zod schemas + audit log
      coverage.
- [ ] Dashboard renders zeros / empty states for a brand-new user.
- [ ] After `POST /api/integrations/simulate-hour` is fired a few
      times, all charts show real data.
- [ ] Period switcher refetches all charts in sync.
- [ ] HR Zones card renders the 5-zone object correctly (`zone1 …
      zone5`).
- [ ] Goal rings render at least 1 ring for new users (default daily
      steps hint if no active goal).
- [ ] TRAINER sees clients block; USER does not.
- [ ] ADMIN sees admin overview; TRAINER does not.
- [ ] Mobile breakpoint: charts stack, FAB visible.
- [ ] DoD ticked.

---

## Cross-member integration points

| Asset | Owner | Used by |
|---|---|---|
| `lib/api/preferences.api.ts` | A | A's Settings; later sprints can reuse |
| `lib/api/trainer.api.ts` (extends) | B | B's dashboard variant; A's Sprint 5 trainer pages |
| `lib/api/admin.api.ts` (creates) | B | B's dashboard variant; A's Sprint 5 admin pages |
| `components/charts/*` | B | A's Profile (sparklines), Sprint 3 health trends |
| `components/settings/PalettePicker` | A | uses `themeStore` (Sprint 1) |
| `lib/permissions.ts` | B (extends) | both |

---

## Independence check

- A's vertical (onboarding/profile/settings) ships even if B's
  dashboard PR isn't merged: A links to a dashboard placeholder.
- B's vertical (dashboard) ships even if A's preferences PR isn't
  merged: B uses the existing `themeStore` (client-only) until A's
  preferences sync lands; the appearance tab in Settings is the only
  consumer of preferences.
- Both depend only on Sprint 1 foundation, not on each other.

---

## Sprint 2 Definition of Done

A user can:

1. Register → onboarding wizard → submit → dashboard.
2. See live charts after `POST /api/integrations/simulate-hour` is
   fired (use the existing dev helper).
3. Open Settings → switch theme to dark → switch palette to Forest →
   refresh page → preferences persist (because they're stored in
   `user_preferences`).
4. Edit profile (height/weight/HRs) → see HR Zones card recompute.
5. Upload a profile image → see it in the topbar/sidebar avatar.
6. As a TRAINER → see the clients block on the dashboard.
7. As an ADMIN → see the admin overview on the dashboard.
