# Sprint 1 — Foundation

> **Theme:** Set up the project. Ship the public surface (landing + auth)
> and the authenticated app shell. By the end of this sprint a brand-new
> visitor can: land → register → log in → land in an empty Dashboard with
> the full sidebar/topbar shell, theme switching, and a working refresh
> token loop against the real backend on `:5000`.

**Duration:** ~1 week
**Milestone:** M1 — First click-through

---

## §0 — Backend Audit (Day 0, both members, ~30 min)

Sprint 1 consumes the auth + user-profile slice of the backend. Every
endpoint below is **already shipped** — verify each one returns the
documented shape before you start the frontend.

| Endpoint | Body / Query | Returns (`data`) | Status |
|---|---|---|---|
| `POST /api/auth/register` | `{ name, email, password }` | `{ user: { id, name, email, created_at } }` — **no tokens** | ✅ |
| `POST /api/auth/login` | `{ email, password }` | `{ accessToken, refreshToken, user: { id, role, name } }` | ✅ |
| `POST /api/auth/refresh` | `{ refreshToken }` | `{ accessToken, refreshToken }` (rotated) | ✅ |
| `POST /api/auth/logout` (Bearer) | `{ refreshToken }` | `null` | ✅ |
| `GET /api/users/me` (Bearer) | — | `{ profile: { id, name, email, role, dob?, sex?, height_cm?, weight_kg?, … } }` | ✅ |
| `GET /api/notifications/unread-count` (Bearer) | — | `{ count }` | ✅ |
| `GET /health` (no `/api`, no auth) | — | `{ status: 'success', message: 'API is running' }` | ✅ |

**Backend tasks for this sprint: none.** All foundation endpoints exist,
have rate limiting, audit logging, and return the spec'd envelope.

> Verification command (with backend running):
> ```bash
> curl -i http://localhost:5000/health
> curl -i -X POST http://localhost:5000/api/auth/register \
>   -H 'Content-Type: application/json' \
>   -d '{"name":"Audit Bot","email":"audit@pulse.app","password":"Test1234!"}'
> ```

---

## Member A — Public surface + auth + motion primitives

### A · Backend tasks
None.

### A-FE-1 — `PublicLayout`
`frontend/src/components/layouts/PublicLayout.tsx`. Sticky transparent →
solid topnav with mobile sheet menu. Rich 4-column footer (Product,
Company, Resources, Legal). Anchor links work in-page.

### A-FE-2 — Landing page
`frontend/src/pages/public/LandingPage.tsx`. Eight animated sections:

1. **Hero** — gradient + grid-bg + parallax glow blobs + headline +
   2 CTAs + trust strip + `HeroPreview` (clearly labelled "Dashboard
   preview").
2. **Logos bar** — neutral wordmarks of supported wearables.
3. **Features grid** — 8 feature cards with hover-reveal gradient.
4. **Promises band** — verifiable claims only (5 HR zones, 25+ badges,
   50+ activity types, ∞ goals). **No fabricated user counts or
   ratings.**
5. **How it works** — 4-step list + parallax workout-card visual.
6. **Testimonials** — 3 cards (placeholder copy + Unsplash avatars).
7. **Pricing** — Free / Pro / Coach (highlighted middle).
8. **Final CTA** — gradient call-to-action card.

### A-FE-3 — `AuthLayout`
`frontend/src/components/layouts/AuthLayout.tsx`. Two-column on
`lg+` — left = branded gradient panel with animated highlights,
right = form slot. Mobile collapses to single column.

### A-FE-4 — Login page
`frontend/src/pages/auth/LoginPage.tsx`. Form: email + password +
"remember me". On submit:

1. `POST /api/auth/login` via `authApi.login`.
2. Persist tokens with `useAuthStore.setSession`.
3. Bootstrap profile: `GET /api/users/me` → `useAuthStore.setProfile`.
4. Redirect to `state.from` if it exists, else `/onboarding` if
   `dob/sex/height_cm/weight_kg` are missing, else `/app/dashboard`.

### A-FE-5 — Register page (TWO-STEP, non-negotiable)
`frontend/src/pages/auth/RegisterPage.tsx`. Form: `name`, `email`,
`password`, `confirm`, `terms`. Live password strength meter.

**Backend register does NOT issue tokens** — flow MUST be:

1. `POST /api/auth/register { name, email, password }`.
2. Immediately `POST /api/auth/login` with the same credentials.
3. Persist tokens.
4. Bootstrap profile via `GET /api/users/me`.
5. `navigate('/onboarding')`.

Do not add `username`, `full_name`, or any other field the backend
doesn't accept.

### A-FE-6 — Auth helpers
- `frontend/src/components/auth/SocialLoginButtons.tsx` — Google,
  Apple, Facebook (UI only, click → sonner toast).
- `frontend/src/components/auth/PasswordInput.tsx` — show/hide eye.
- `frontend/src/components/auth/PasswordStrength.tsx` — 5 rules,
  animated progress bar.
- `frontend/src/pages/auth/ForgotPasswordPage.tsx` — placeholder UI
  that shows a "Check your inbox" toast (no backend yet).

### A-FE-7 — Motion primitives (shared library)
`frontend/src/components/motion/`:

- `FadeIn` — viewport-triggered fade + rise.
- `StaggerList` — staggered children reveal.
- `ScrollReveal` — scroll-progress driven scale + opacity.
- `ParallaxSection` — Y-translate proportional to scroll.
- `PageTransition` — `AnimatePresence` keyed on `location.pathname`.
- `AnimatedNumber` — `motion.useTransform` count-up for KPIs.

Reused by Member B in the AppLayout and by every later sprint.

### A-FE-8 — Public 404
`frontend/src/pages/system/NotFoundPage.tsx` — branded 404 with
parallax blobs, "Back home" + "Open dashboard" CTAs.

### A · Acceptance checklist

- [ ] All listed BE endpoints verified with `curl` or Postman.
- [ ] Landing scrolls smoothly, no jank at 60 fps.
- [ ] Login wires to `POST /auth/login`, stores both tokens, bootstraps
      `/users/me`.
- [ ] Register does the **two-step**: `register` → `login` → `me` →
      onboarding.
- [ ] Social buttons fire toast (no SDK calls).
- [ ] Public pages look right at 375 / 768 / 1280 / 1920 px.
- [ ] Motion primitives respect `prefers-reduced-motion`.
- [ ] Sprint 1 DoD (§18 of `FRONTEND-INSTRUCTIONS.md`) ticked.

---

## Member B — Theming, shell, routing, infra

### B · Backend tasks
None.

### B-FE-1 — Tailwind + Sunrise Energy palette
`frontend/tailwind.config.ts` + `frontend/src/index.css`.

- Locked default palette = **Sunrise Energy** with the exact tokens
  from §4.1 of `FRONTEND-INSTRUCTIONS.md`:

  | Token | Colour | Hex |
  |---|---|---|
  | `--background` | Cream | `#FFF8F0` |
  | `--foreground` | Charcoal | `#18181B` |
  | `--secondary` | Midnight Indigo | `#1A1B3A` |
  | `--primary` | Sunrise Orange | `#FF7849` |
  | `--success` | Mint | `#4ADE80` |
  | `--accent` | Coral Pink | `#FF9F87` |
  | `--brand-lavender` | Soft Lavender | `#A78BFA` |
  | `--destructive` | Red | `#EF4444` |

- Three alt palettes selectable in Settings: Forest, Ocean, Sunset.
- Domain `--brand-*` tokens (orange, mint, coral, lavender, indigo,
  charcoal, cream, red) so a feature like the sleep ring can lock onto
  Soft Lavender even after a palette switch.

### B-FE-2 — shadcn-style primitives
`frontend/src/components/ui/*`. Hand-build from Radix to avoid the
shadcn CLI's interactive setup. Required for Sprint 1 + 2:

`button, card, input, label, dialog, sheet, dropdown-menu, avatar,
badge, separator, scroll-area, tooltip, skeleton, progress, switch,
tabs, popover, sonner`.

### B-FE-3 — Theme store + provider
- `frontend/src/stores/themeStore.ts` — Zustand + persist. State:
  `mode: 'light'|'dark'|'system'`, `palette: 'default'|'forest'|'ocean'|'sunset'`.
- `frontend/src/components/theme/ThemeProvider.tsx` — writes
  `data-mode` + `data-palette` on `<html>` and listens to
  `matchMedia('(prefers-color-scheme: dark)')`.
- `frontend/src/components/theme/ThemeToggle.tsx` — dropdown with mode
  options + 4 palette swatches.

### B-FE-4 — Routing + auth store + guards
- `frontend/src/lib/routes.ts` — single source of truth for paths.
- `frontend/src/stores/authStore.ts` — Zustand + persist with
  `user`, `profile`, `accessToken`, `refreshToken`, `status`.
- `frontend/src/components/guards/ProtectedRoute.tsx` — bounce to
  `/login` if no token, preserve `from` location.
- `frontend/src/components/guards/GuestRoute.tsx` — bounce
  authenticated users away from auth screens.
- `frontend/src/components/guards/RoleGuard.tsx` — bounce to
  `/forbidden` if `user.role` ∉ `allow`.
- `frontend/src/routes.tsx` — `createBrowserRouter` + lazy routes per
  page, all wrapped in `<Suspense fallback={<FullPageLoader />}>`.

### B-FE-5 — Axios client + API modules + React Query
- `frontend/src/lib/api/client.ts` — base URL from `VITE_API_URL`
  (default `http://localhost:5000/api`). JWT bearer interceptor.
  Refresh-on-401 with queued retries; **rotates BOTH tokens** the
  backend returns. Toast on 5xx only.
- Export `unwrap<T>(response)` to peel `{ status, message, data }`.
- `frontend/src/lib/api/auth.api.ts` — login / register / refresh /
  logout. All request/response shapes match §0.
- `frontend/src/lib/api/users.api.ts` — `getProfile()` (unwraps
  `data.profile`), `updateProfile`, `completeOnboarding`,
  `uploadProfileImage`.
- `frontend/src/lib/api/notifications.api.ts` — `list`,
  `getUnreadCount`, `markRead`, `markAllRead`, `remove` (used by the
  Topbar bell from day one).
- `frontend/src/hooks/useProfile.ts` — `useQuery(['users','me'])`
  that writes back to `authStore.profile`.
- `frontend/src/lib/queryClient.ts` — `staleTime: 30_000`, no retry
  on 4xx, `refetchOnWindowFocus: false`.

### B-FE-6 — App shell
- `frontend/src/components/layouts/AppLayout.tsx` — calls `useProfile()`
  on mount; renders `<Sidebar>` (lg+) + `<Sheet>` Sidebar (mobile) +
  `<Topbar>` + `<PageTransition><Outlet /></PageTransition>`.
- `frontend/src/components/layouts/Sidebar.tsx` — collapsible (persists
  width to localStorage), RBAC-aware sections (Overview, Activity,
  Progress, Social, Coach, Admin, You), profile widget at bottom-left
  with avatar + name + email + Settings + Sign out.
- `frontend/src/components/layouts/Topbar.tsx` — search bar (stub),
  theme toggle, notifications bell with **live unread count** from
  `/notifications/unread-count` (refetch every 60 s), profile dropdown.
- `frontend/src/components/layouts/sidebar-config.ts` — central nav
  graph with role gating; `visibleSections(role)` filter.

### B-FE-7 — System pages
- `frontend/src/pages/system/ForbiddenPage.tsx` — 403.
- `frontend/src/components/common/Loader.tsx` — `Loader` +
  `FullPageLoader` (used by Suspense).

### B-FE-8 — Vite, env, scripts, ESLint, Prettier
- `frontend/vite.config.ts` with path alias `@/* → ./src/*`.
- `frontend/tsconfig.json` + `tsconfig.app.json` + `tsconfig.node.json`
  (strict TS, paths configured).
- `frontend/.env`, `.env.example`:
  ```
  VITE_API_URL=http://localhost:5000/api
  VITE_APP_NAME=Pulse
  ```
- `frontend/.gitignore` excludes `sprints/` so the planning docs
  don't ride along to `main`.
- `frontend/.eslintrc.cjs` + `.prettierrc` with
  `prettier-plugin-tailwindcss`.
- `package.json` scripts: `dev`, `build`, `preview`, `typecheck`
  (`tsc --noEmit`), `lint`.

### B · Acceptance checklist

- [ ] All listed BE endpoints verified before any FE wiring.
- [ ] Theme + palette switch persists across reloads.
- [ ] Sidebar collapses, mobile sheet works, profile widget popover
      shows correct user.
- [ ] `/app/*` redirects unauthenticated users to `/login`.
- [ ] `/app/admin/*` blocked for `USER` with `<ForbiddenPage />`.
- [ ] Page transitions smooth, no layout shift.
- [ ] Topbar bell shows live unread count from the backend.
- [ ] `npm run typecheck` and `npm run build` pass.

---

## Cross-member integration points

| Asset | Owner | Used by |
|---|---|---|
| `components/motion/*` | A | B in `AppLayout`'s `<PageTransition>` |
| `stores/authStore.ts` | B | A in Login + Register |
| `lib/api/auth.api.ts` + `users.api.ts` + `client.ts` + `unwrap()` | B | A in Login + Register |
| `components/ui/*` | B | A everywhere |
| `components/guards/*` | B | A's auth pages (`GuestRoute`) |
| `components/auth/SocialLoginButtons.tsx` | A | A in Login + Register |

**Sync points:**
- End of Day 2: theme + shadcn primitives ready (B unblocks A's auth pages).
- End of Day 4: auth store + API client ready (A wires Login + Register).
- End of Day 6: AppShell ready (both verify role-aware sidebar together).

---

## Independence check

- Member A's vertical can be demo'd on its own: landing scrolls, login
  + register hit the real backend, social buttons toast.
- Member B's vertical can be demo'd on its own: open `/app` while
  signed in (use a token from a manual `curl` login), see the shell,
  toggle themes/palettes, log out.
- The Dashboard placeholder + Onboarding placeholder live in Sprint 1
  so navigating from the sidebar always lands somewhere intentional.

---

## Sprint 1 Definition of Done

A new visitor can:

1. Open `/`, scroll the full landing, feel like it's a real product.
2. Click "Get started" → `/register` → fill name/email/password →
   submit → see the two-step flow run (register → login → me) in the
   network tab.
3. Be redirected to `/onboarding` (placeholder for Sprint 2 — but
   accessible).
4. Manually visit `/app/dashboard` → see the empty Dashboard wrapped in
   the full sidebar + topbar, with theme/palette switching live.
5. Click sign-out from the profile widget → `POST /auth/logout` →
   `/login`.

Both members ✅ their checklists, PRs reviewed, merged to `main` (the
`sprints/` folder stays out of the merge per `.gitignore`).
