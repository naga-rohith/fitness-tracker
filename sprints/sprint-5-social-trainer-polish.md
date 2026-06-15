# Sprint 5 — Social + Trainer + Admin + Production Polish

> **Theme:** Open the platform up. Social feed, friends, challenges,
> leaderboards, and the trainer surface on Member A. Admin console,
> cinematic landing finalisation, accessibility, performance, and the
> deploy on Member B. Ship a release-ready build.

**Duration:** ~1 week
**Milestone:** M5 — GA-ready

---

## §0 — Backend Audit (Day 0, both members, ~1 hour)

### Social

| Endpoint | Body / Query | Returns | Status |
|---|---|---|---|
| `POST /api/social/friends/request` | `{ recipientId }` | `{ request }` | ✅ |
| `PATCH /api/social/friends/:id/status` | `{ status: 'ACCEPTED'\|'REJECTED'\|'BLOCKED' }` | `{ friendship }` | ✅ |
| `GET /api/social/friends?status` | filter | `{ friends[] }` | ⚠️ exists; **add status filter** (Member A backend task) |
| `GET /api/social/users/search?q&limit` | search | `{ users[] }` (id, name, profile_image) | ❌ Member A backend task |
| `POST /api/social/feed` | `{ content, activityId?, image_url?, visibility? }` | `{ post }` | ✅ |
| `GET /api/social/feed?scope&page&limit` | scope=`me\|friends\|public` | `{ posts[], total }` | ⚠️ exists; **add scope + pagination** (Member A backend task) |
| `POST /api/social/feed/:id/react` | `{ type }` | `{ reaction }` | ✅ |
| `POST /api/social/feed/:id/comment` | `{ content }` | `{ comment }` | ✅ |
| `GET /api/social/feed/:id` | — | `{ post, reactions[], comments[] }` | ❌ Member A backend task |
| `DELETE /api/social/feed/:id` | — | `{ id }` | ❌ Member A backend task |

### Challenges

| Endpoint | Body / Query | Returns | Status |
|---|---|---|---|
| `POST /api/challenges` | `{ title, description, type, target, starts_on, ends_on, visibility }` | `{ challenge }` | ✅ |
| `GET /api/challenges?scope&status&page&limit` | filter | `{ challenges[], total }` | ❌ Member A backend task |
| `GET /api/challenges/:id` | — | `{ challenge, participants[] }` | ❌ Member A backend task |
| `POST /api/challenges/:id/join` | — | `{ participation }` | ✅ |
| `POST /api/challenges/:id/leave` | — | `{ id }` | ❌ Member A backend task |
| `GET /api/challenges/:id/leaderboard?limit` | — | `{ rows: [{ user, score, rank }] }` | ✅ |

### Trainer

| Endpoint | Body / Query | Returns | Status |
|---|---|---|---|
| `POST /api/trainer/connections/request` | `{ trainerId? \| clientId? }` | `{ connection }` | ✅ |
| `PATCH /api/trainer/connections/:id/status` | `{ status }` | `{ connection }` | ✅ |
| `GET /api/trainer/clients` | — | `{ clients[] }` | ✅ |
| `GET /api/trainer/clients/:id/summary` (TRAINER) | — | `{ profile, latest_metrics, last_workout, goals[], recent_activities[] }` | ❌ Member A backend task |
| `GET /api/trainer/professionals` | — | `{ professionals[] }` | ✅ |
| `POST /api/trainer/feedback` | `{ clientId, content, rating? }` | `{ feedback }` | ✅ |
| `GET /api/trainer/feedback?clientId&page&limit` | filter | `{ feedback[] }` | ✅ |
| `GET /api/trainer/dashboard-summary` | — | `{ active_clients, pending_requests, awaiting_feedback, recent_clients[] }` | ✅ (shipped in Sprint 2) |

### Admin

| Endpoint | Body / Query | Returns | Status |
|---|---|---|---|
| `GET /api/admin/dashboard-summary` | — | `{ total_users, active_users_7d, total_activities, recent_signups[], audit_event_count_24h }` | ✅ (shipped in Sprint 2) |
| `GET /api/admin/users?q&role&status&page&limit` | filter | `{ users[], total }` | ❌ Member B backend task |
| `PATCH /api/admin/users/:id` | `{ role?, status? }` | `{ user }` | ❌ Member B backend task |
| `GET /api/admin/audit-logs?from&to&action&actor&page&limit` | filter | `{ logs[], total }` | ❌ Member B backend task |
| `GET /api/admin/system/health` | — | `{ db: 'ok', api: 'ok', uptime_sec, memory_mb }` | ❌ Member B backend task |

---

## Member A — Social + Trainer surface

### A · Backend tasks

#### A-BE-1 — Friends list filter
Add `?status=ACCEPTED|PENDING|BLOCKED` query to
`GET /social/friends` and validate via Zod. Default = `ACCEPTED`.
Include `direction` (incoming/outgoing) for `PENDING`.

#### A-BE-2 — User search
`GET /social/users/search?q&limit` — case-insensitive
`name ILIKE '%q%' OR email ILIKE 'q%'`. Limit 20. Excludes self,
blocked users, and existing friends from results (or marks them with
a `relationship` field). Audit-logged.

#### A-BE-3 — Feed scope + pagination + single post
- Update `GET /social/feed` to accept
  `?scope=me|friends|public&page&limit`. Default `friends`.
- New `GET /social/feed/:id` returns the post + reactions + comments
  sorted oldest-first.
- New `DELETE /social/feed/:id` (author or ADMIN only).

#### A-BE-4 — Challenges list, detail, leave
- `GET /challenges?scope=mine|joined|public&status=upcoming|active|ended`
- `GET /challenges/:id` returns challenge + participants + my
  participation row.
- `POST /challenges/:id/leave` (cannot leave if already finished).

#### A-BE-5 — Trainer client summary
`GET /trainer/clients/:id/summary` (TRAINER+/PROVIDER+/ADMIN). Reuses
existing models to aggregate:
- Latest weight, resting HR, max HR, sleep score (today + 7-day avg).
- Last completed workout session.
- Active goals + progress.
- Last 10 activities.
- Last 5 feedback rows.

Owner check: the trainer must have an `ACCEPTED` connection with the
client. 403 otherwise.

### A · Frontend tasks

#### A-FE-1 — Social feed page
`frontend/src/pages/app/social/FeedPage.tsx`:
- Composer card (textarea + activity-attach + image attach + visibility
  selector) → `POST /social/feed`.
- Tabs: Friends / Public / Mine — each maps to `?scope=`.
- Infinite scroll feed (`useInfiniteQuery`).
- `<PostCard>` with reactions row (👍 ❤️ 🎉 💪 🔥), comment count,
  click-through to detail.
- Optimistic reactions (`POST /feed/:id/react`).

#### A-FE-2 — Post detail
`frontend/src/pages/app/social/PostDetailPage.tsx`. Larger post,
reaction summary popover (who reacted), comment list with optimistic
add. Author can delete (`DELETE /feed/:id`).

#### A-FE-3 — Friends page
`frontend/src/pages/app/social/FriendsPage.tsx`. Tabs: Friends,
Requests (in/out), Find people.
- "Find people" tab → `<UserSearchBar>` debounced query against
  `GET /users/search` → result list with "Add friend" button.
- "Requests" tab → accept/reject/block via
  `PATCH /friends/:id/status`.

#### A-FE-4 — Challenges hub
`frontend/src/pages/app/social/ChallengesPage.tsx`:
- Hero strip: 3 featured challenges.
- Filter chips (Mine / Joined / Public, Status).
- `<ChallengeCard>` with countdown ring + participant avatars.
- Join CTA → `POST /challenges/:id/join`.

#### A-FE-5 — Challenge detail + leaderboard
`frontend/src/pages/app/social/ChallengeDetailPage.tsx`:
- Title, dates, description, "Leave" / "Join".
- Leaderboard table (`<LeaderboardTable>`) — top 50 + a sticky "You"
  row.
- Live progress chart of self vs peers' median (Recharts).

#### A-FE-6 — "Create challenge" wizard
For TRAINER/ADMIN/eligible USERs (per backend rule). Multi-step:
type (steps/distance/workouts/calories), target, dates, visibility,
invite list (search → multi-select).

#### A-FE-7 — Trainer surface
`frontend/src/pages/app/trainer/`:

- `TrainerDashboardPage.tsx` — KPI tiles (active clients, pending
  requests, awaiting feedback, this-week sessions assigned). Uses
  `/trainer/dashboard-summary`.
- `ClientsListPage.tsx` — sortable/filterable list with quick-glance
  stats and a "Send plan" button (deep links to Sprint 4 plan
  builder).
- `ClientDetailPage.tsx` — uses A-BE-5. Three columns: profile +
  metrics, recent activities + sessions, feedback timeline.
- `<FeedbackComposer>` — modal with `content` + optional `rating`
  (5-star) → `POST /trainer/feedback`. Optimistic add to timeline.

#### A-FE-8 — RBAC-aware sidebar entries
Extend `sidebar-config.ts`:

- USER → Social tab (Feed, Friends, Challenges) + Coach tab
  (Trainers — list of `professionals` from `/trainer/professionals`).
- TRAINER → Coach tab swaps to (Dashboard, Clients, Feedback).
- ADMIN → both Coach and Admin tabs visible (Member B owns Admin).

### A · Acceptance checklist

- [ ] All 5 BE additions ship with Zod + audit logging + RBAC where
      relevant.
- [ ] Reactions and comments are optimistic with full rollback on
      error.
- [ ] User search debounces ≥250 ms; doesn't fire on empty string.
- [ ] Challenge leaderboard refetches on `joinChallenge` + every 30 s
      while page is visible.
- [ ] Trainer can only view client summaries for `ACCEPTED`
      connections (403 page handled).
- [ ] Mobile feed: composer collapses, reactions wrap, infinite scroll
      smooth.
- [ ] DoD ticked.

---

## Member B — Admin + cinematic polish + a11y/perf + deploy

### B · Backend tasks

#### B-BE-1 — `GET /api/admin/users` + `PATCH /api/admin/users/:id`
- List: `?q&role&status&page&limit`, sort by `created_at DESC`.
- Returns sanitised user rows (no password hashes).
- Patch: change `role` or `status` (ACTIVE/SUSPENDED/DELETED). Audit
  log every change with `actor_id`, `target_user_id`, `before/after`.
- ADMIN only.

#### B-BE-2 — `GET /api/admin/audit-logs`
Paginated read of `audit_logs` with `from/to/action/actor` filters.
ADMIN only. Ensure GIN/B-tree indexes on `(created_at, action,
actor_id)` exist.

#### B-BE-3 — `GET /api/admin/system/health`
Returns `{ db, api, uptime_sec, memory_mb, node_version, env }`.
- `db` = `'ok'` if `SELECT 1` succeeds.
- ADMIN only.

#### B-BE-4 — Production hardening
- Verify `helmet`, `cors`, `compression`, `express-rate-limit` are
  in `app.ts`.
- Verify the global error handler returns the standard envelope and
  logs at `error` level.
- `npm audit --omit=dev` clean.

### B · Frontend tasks

#### B-FE-1 — Admin dashboard
`frontend/src/pages/app/admin/AdminDashboardPage.tsx`:
- KPI tiles: total users, active users (7d), total activities,
  audit events (24h), uptime.
- Recent signups list.
- System health card with live `GET /admin/system/health`
  (refetch 30 s).

#### B-FE-2 — Users management
`frontend/src/pages/app/admin/UsersPage.tsx`:
- DataTable (sticky header, sortable columns, pagination, density
  toggle).
- Filter rail: role multi-select, status, signup-date range.
- Row actions menu: "Edit role", "Suspend", "Restore", "View audit
  trail" (cross-links to B-FE-3 with prefilter).
- Edit dialog → `PATCH /admin/users/:id`.

#### B-FE-3 — Audit log viewer
`frontend/src/pages/app/admin/AuditLogsPage.tsx`:
- DataTable with filters (action, actor, date range).
- Click a row → side-panel with raw JSON `before`/`after` diff.
- Export to Excel via existing `useExportToExcel`.

#### B-FE-4 — System status page
`frontend/src/pages/app/admin/SystemPage.tsx`:
- DB latency, API uptime, memory, env badges.
- "Run migration check" button (calls a guarded admin route — out of
  scope for v1; show "Coming soon" tooltip if not implemented).

#### B-FE-5 — Cinematic landing finalisation
Take `LandingPage.tsx` from Sprint 1 to "feels expensive":
- GSAP + ScrollTrigger pinned scenes for "How it works".
- Parallax background blobs depth-layered (3 levels).
- Marquee logos with mouse-pause.
- Hero CTA with magnetic pointer.
- Lottie or Rive accents on Features grid (lazy).
- Hero `<HeroPreview>` upgraded to a subtle live mock that animates
  metrics via `<AnimatedNumber>` (still labelled "preview").

All of this respects `prefers-reduced-motion` (replace with simple
fades).

#### B-FE-6 — Accessibility pass
- Run axe-core on every key page; target zero serious/critical
  violations.
- Focus-visible rings on every interactive element using the brand
  primary token.
- Skip-to-content link on PublicLayout + AppLayout.
- All form inputs paired with `<label>`; all icon-only buttons have
  `aria-label`.
- Colour contrast ≥ 4.5:1 for body text in every palette + mode.
- Keyboard navigation for: dialogs, popovers, nav, dashboard FAB,
  feed reactions, leaderboards.

#### B-FE-7 — Performance pass
- Lighthouse mobile target: Performance ≥ 90, A11y ≥ 95, BP ≥ 95,
  SEO ≥ 95.
- Route-based code splitting (already via `React.lazy`); audit
  bundle with `vite-bundle-visualizer` and split heavy
  charts/leaflet/xlsx.
- Image optimization: convert hero/featured images to WebP/AVIF,
  add `width/height` to prevent CLS.
- Memoise expensive list items (React Query selectors,
  `<MetricCard>` props).
- Defer non-critical scripts; preload fonts; preconnect to API.

#### B-FE-8 — Deploy + ops
- Add `frontend/Dockerfile` (multi-stage Node 20 → nginx).
- `frontend/.env.production.example` with `VITE_API_URL` placeholder.
- GitHub Actions workflow `frontend.yml` — typecheck, lint, build,
  upload artefacts. Optional `deploy.yml` to push the static bundle
  to Vercel/Netlify (commented placeholders).
- README "Deploying" section with env vars + DNS notes.

### B · Acceptance checklist

- [ ] All 4 BE additions ship with audit log + ADMIN gate.
- [ ] Admin can search/filter users and change roles/status with
      auditable trail.
- [ ] Audit logs page handles 10k+ rows via server-side pagination
      without freezing.
- [ ] System status page reflects backend reality.
- [ ] Lighthouse run on `/`, `/login`, `/app/dashboard` hits the
      targets above.
- [ ] axe-core run on the 8 most-used pages: 0 serious/critical
      violations.
- [ ] `npm run build` produces a deployable static bundle; Docker
      image starts and serves the SPA correctly.
- [ ] DoD ticked.

---

## Cross-member integration points

| Asset | Owner | Used by |
|---|---|---|
| `<DataTable>` (built once) | B | A's challenge leaderboard, trainer feedback list |
| `<UserSearchBar>` | A | B's admin user-pick dialogs (e.g. assign role) |
| `lib/permissions.ts` (final form) | both | sidebar, every page guard |
| `useExportToExcel` (Sprint 2) | both | admin audit logs, trainer feedback |

---

## Independence check

- A's vertical (social + trainer) demoes with B's admin still in
  draft: no dependency on admin.
- B's vertical (admin + polish + deploy) demoes with A's social still
  in draft: admin pages don't need social data; landing polish doesn't
  touch social code.
- Polish work (a11y, perf, landing) lands as B's final 2 days; A
  handles their own a11y review on their pages.

---

## Sprint 5 Definition of Done — and Project Done

A user (any role) can:

1. **Social:** post → react → comment → search a friend → send
   request → accept → join a challenge → see themselves on the
   leaderboard.
2. **Trainer:** as TRAINER, accept a client connection, open the
   client's summary, leave structured feedback, assign a Sprint-4
   workout plan.
3. **Admin:** as ADMIN, search users, change a role, browse audit
   logs of that change, see system health green.
4. **Production polish:** open the landing on a 3G throttled mobile
   profile and feel like it's a real, expensive product. Tab through
   every screen with the keyboard. Run axe and Lighthouse and pass.
5. **Deploy:** `npm run build` + serve the bundle behind a real
   reverse proxy with `VITE_API_URL` pointing at a deployed backend.

Final tag: `v1.0.0`. Ship it.
