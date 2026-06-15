# Frontend Sprints — Roadmap

A 5-sprint plan for **two team members working in parallel** on the
fitness-tracking app. Each sprint covers one feature domain and ships
**both backend tweaks and frontend code** for that domain.

> Read [`FRONTEND-INSTRUCTIONS.md`](./FRONTEND-INSTRUCTIONS.md) **first**.
> §0 of that doc is the ground truth on the backend's existing contracts
> (port 5000, response envelope, auth payloads, etc.). Never invent API
> shapes; never display fabricated data.

---

## Working Model — Vertical Slices, Backend-First

Every sprint follows the **same three-phase rhythm**:

### Phase 1 — Backend Audit (Day 0, ~30–60 min, both members together)

Open the sprint file, walk through **§0 Backend Audit** as a pair. For
every endpoint listed:

- ✅ **Ready** — exists in the backend and returns the shape the frontend
  needs. Move on.
- ⚠️ **Tweak needed** — exists but requires a small change (extra field,
  validation, query param, RBAC rule). Note the owner.
- ❌ **Missing** — the backend has nothing matching this need. Note the
  owner.

The audit ends with a list of backend tasks owned by Member A or Member B.

### Phase 2 — Backend Tasks Ship First

Each member opens a **backend PR** for their gaps before touching the
frontend. Backend PRs:

1. Add controller / route / schema in `backend/src/`.
2. Add a Zod schema for any body or query params (`backend/src/schemas/`).
3. Add a migration in `backend/migrations/` if a table or column is
   needed; run via `npm run migrate`.
4. Document the new endpoint in `backend/README.md`.
5. Get reviewed and merged by the **other** member.

> No frontend code that consumes a not-yet-merged backend endpoint. If
> you find yourself blocked, swap to a different frontend task in your
> slice that doesn't depend on the missing backend.

### Phase 3 — Frontend Vertical (Member A, Member B, in parallel)

Each member owns a **vertical slice** of the sprint:

- All the frontend pages, components, and API wrappers for their
  feature(s).
- The matching backend tweaks they shipped in Phase 2.
- Their own acceptance checklist that includes both BE + FE.

A's slice and B's slice are **independent** — neither depends on the
other to ship. You can demo A's vertical without B's branch merged, and
vice versa.

---

## Independence Rules

These rules keep sprints unblockable:

1. **No cross-member runtime dependency within a sprint.** If A's
   feature needs to render data from B's feature, fall back to a stub
   or empty state until B's slice merges (and vice versa).
2. **Shared infrastructure ships in Sprint 1.** App shell, axios
   client, theme system, motion primitives, guards, and shadcn-style UI
   primitives all live in Sprint 1 so every later sprint can assume
   they're there.
3. **Each slice has its own backend domain.** A and B don't both write
   migrations on the same table in the same sprint. If a shared table
   is touched, that work goes into Sprint 1's foundation or is owned by
   one member with a clear hand-off.
4. **Sprints can run in parallel** (after Sprint 1). If your team has
   the bandwidth, two pairs can run Sprint 2 and Sprint 3 simultaneously
   — they touch different domains and different files.

---

## Team

| Role | Name | Track focus |
|---|---|---|
| **Member A** | _(fill name)_ | UX-heavy. Public surface + people-facing flows (auth, onboarding, profile, activities, social, trainer). |
| **Member B** | _(fill name)_ | Logic-heavy. App shell, dashboards, charts, motivation systems (goals, achievements, notifications), polish, deploy. |

Both members do **both** backend and frontend within their slice. The
split balances surface area; neither owns the entire backend or entire
frontend.

---

## Sprint Overview

| Sprint | Theme | Member A vertical | Member B vertical |
|---|---|---|---|
| [**1**](./sprint-1-foundation.md) | Foundation: auth + landing + app shell | Public surface + auth flow + motion primitives | Theming + shadcn primitives + routing + guards + axios + app shell |
| [**2**](./sprint-2-onboarding-dashboard.md) | First-time user + dashboard | Onboarding wizard + Profile + Settings (incl. preferences API) | Dashboard + charts + role variants (incl. trainer/admin summary APIs) |
| [**3**](./sprint-3-activities-health.md) | Daily tracking primitives | Activities (record + history + detail) | Health logging (weight, water, sleep, heart-rate trends) |
| [**4**](./sprint-4-workouts-goals-achievements.md) | Workouts + motivation | Workouts (library + plans + sessions) + Nutrition | Goals + Achievements + Notifications |
| [**5**](./sprint-5-social-trainer-polish.md) | Community + trainer + production polish | Social (feed + friends + challenges) + Trainer surface | Admin + cinematic landing polish + a11y + perf + deploy |

---

## Working Agreement

1. **Backend audit before frontend code.** Always.
2. **One vertical per branch** — don't mix domains.
3. **Backend PRs reviewed by the other member.** No self-merge on
   backend changes.
4. **Daily 15-min sync.** What did you ship yesterday, what's blocking,
   what backend gaps surfaced.
5. **Shared types live in BOTH `backend/src/types/` and
   `frontend/src/types/`.** When you change one, change the other in
   the same PR.
6. **DoD must be ticked off in every PR description.**

---

## Cross-sprint shared deliverables

Built once in Sprint 1, reused by everyone:

- `frontend/src/components/ui/*` — shadcn primitives (Member B)
- `frontend/src/components/layouts/*` — AppLayout, Sidebar, Topbar, AuthLayout, PublicLayout (Member B)
- `frontend/src/components/motion/*` — PageTransition, FadeIn, ScrollReveal, ParallaxSection, StaggerList (Member A)
- `frontend/src/components/guards/*` — ProtectedRoute, GuestRoute, RoleGuard (Member B)
- `frontend/src/lib/api/client.ts` + `unwrap()` (Member B)
- `frontend/src/stores/{authStore,themeStore}.ts` (Member B)

If any of these need extending in a later sprint, the change goes into
that sprint's slice — owned by whoever needs it. Document the extension
in the relevant sprint file.

---

## Milestones

| Milestone | After sprint | What you can demo |
|---|---|---|
| **M1: First click-through** | 1 | Visit landing → register → login → see (empty) dashboard with sidebar/topbar |
| **M2: Real data flowing** | 2 | Onboard → dashboard with live charts + HR zones + theme switcher + role-aware widgets |
| **M3: Full tracking** | 3 | Record an activity, log weight/water/sleep, browse exercises, log a meal |
| **M4: Community on** | 4 | Add a friend, post to feed, receive a notification, set & hit a goal, earn a badge |
| **M5: GA-ready** | 5 | Trainer manages clients, app passes a11y + perf checks, deploys to staging |

---

## Status board (post in Slack/Discord daily)

```
Sprint <N> · Day <X>/<total>
A · BE: <yesterday → today, blockers>
A · FE: <yesterday → today, blockers>
B · BE: <yesterday → today, blockers>
B · FE: <yesterday → today, blockers>
```
