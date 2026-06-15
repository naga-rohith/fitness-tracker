# Sprint 4 — Workouts + Nutrition + Goals + Achievements + Notifications

> **Theme:** Build the motivation engine. Workouts (browse → plan →
> session) and nutrition logging on Member A; goals, achievements, and
> the notification centre on Member B. By the end of this sprint a
> user actively tracks reps, plans meals, sees daily macros, sets
> goals, hits them, and gets badged.

**Duration:** ~1 week
**Milestone:** M4 — Motivation engine live

---

## §0 — Backend Audit (Day 0, both members, ~1 hour)

### Workouts

| Endpoint | Body / Query | Returns | Status |
|---|---|---|---|
| `GET /api/workouts/library?type&muscle&equipment&q&page&limit` | filters | `{ exercises[], total, page, limit }` | ⚠️ exists; **add filter + pagination** (Member A backend task) |
| `GET /api/workouts/exercises/:id` | — | `{ exercise }` (full instructions, video, muscles) | ❌ Member A backend task |
| `POST /api/workouts/plans` | `{ name, description?, schedule[], exercises[] }` | `{ plan }` | ✅ |
| `GET /api/workouts/plans?mine&assigned` | — | `{ plans[] }` | ❌ Member A backend task |
| `GET /api/workouts/plans/:id` | — | `{ plan }` | ❌ Member A backend task |
| `POST /api/workouts/assign` | `{ planId, userId, startsOn }` | `{ assignment }` | ✅ |
| `POST /api/workouts/sessions/start` | `{ planId? }` | `{ session }` | ❌ Member A backend task |
| `POST /api/workouts/sessions/:id/end` | `{ notes? }` | `{ session, achievements[] }` | ❌ Member A backend task |
| `POST /api/workouts/sets/complete` | `{ sessionId, exerciseId, reps, weight_kg?, duration_sec? }` | `{ set }` | ✅ |

### Nutrition

| Endpoint | Body / Query | Returns | Status |
|---|---|---|---|
| `GET /api/nutrition/foods?q&page&limit` | search | `{ foods[], total }` | ✅ (already validates) |
| `POST /api/nutrition/foods` | `{ name, calories, protein_g, carbs_g, fat_g, serving_size_g }` | `{ food }` | ✅ |
| `POST /api/nutrition/logs` | `{ foodId, servings, meal_type, logged_at? }` | `{ log }` | ✅ |
| `GET /api/nutrition/logs?date` | day | `{ logs[] }` | ✅ |
| `DELETE /api/nutrition/logs/:id` | — | `{ id }` | ✅ |
| `GET /api/nutrition/summary?date` | day | `{ totals: { calories, protein, carbs, fat }, by_meal: {...} }` | ✅ |
| `GET /api/nutrition/goals` | — | `{ daily_calories, protein_g, carbs_g, fat_g }` | ❌ Member A backend task (small) |
| `PATCH /api/nutrition/goals` | partial | `{ goals }` | ❌ Member A backend task (small) |

### Goals

| Endpoint | Body / Query | Returns | Status |
|---|---|---|---|
| `GET /api/goals` | — | `{ goals: GoalProgress[] }` | ✅ |
| `POST /api/goals` | `{ type, target_value, unit, period, starts_on?, ends_on? }` | `{ goal }` | ✅ |
| `GET /api/goals/:id/progress` | — | `{ progress }` | ✅ |
| `PATCH /api/goals/:id` | partial | `{ goal }` | ✅ |
| `DELETE /api/goals/:id` | — | `{ id }` | ✅ (deactivates) |
| `POST /api/goals/check-progress` | — | `{ updated[] }` | ✅ |
| `GET /api/goals/recommendations` | — | `{ suggestions: GoalSuggestion[] }` | ❌ Member B backend task |

### Achievements

| Endpoint | Body / Query | Returns | Status |
|---|---|---|---|
| `GET /api/achievements/badges` | — | `{ badges[] }` | ✅ |
| `GET /api/achievements/me` | — | `{ achievements[] }` | ✅ |
| `POST /api/achievements/evaluate` | — | `{ unlocked[] }` | ✅ |
| `POST /api/admin/badges` | `{ code, name, description, icon, criteria, level }` | `{ badge }` | ✅ |

### Notifications

| Endpoint | Body / Query | Returns | Status |
|---|---|---|---|
| `GET /api/notifications?type&read&page&limit` | filters | `{ notifications[], total }` | ✅ |
| `GET /api/notifications/unread-count` | — | `{ count }` | ✅ |
| `PATCH /api/notifications/:id/read` | — | `{ id }` | ✅ |
| `PATCH /api/notifications/read-all` | — | `{ updated }` | ✅ |
| `DELETE /api/notifications/:id` | — | `{ id }` | ✅ |

---

## Member A — Workouts + Nutrition

### A · Backend tasks

#### A-BE-1 — `GET /api/workouts/library` filters + pagination
Update `workoutController.getExercises` to accept
`?type&muscle&equipment&q&page&limit`. Validate via Zod schema in
`backend/src/schemas/workout.schema.ts`. Return `{ exercises, total,
page, limit }`. Add an index on `(muscle_group, type)` if missing.

#### A-BE-2 — `GET /api/workouts/exercises/:id`
Returns the single exercise + media + alternative-exercises. 404 if
not found. Use existing model.

#### A-BE-3 — `GET /api/workouts/plans` and `GET /api/workouts/plans/:id`
- `?mine=true` → plans created by `req.user`.
- `?assigned=true` → plans assigned to `req.user`.
- Default → both, deduplicated.
- `/:id` → plan + nested days + exercises.

Both validate UUID params and run audit logs.

#### A-BE-4 — Workout sessions
New endpoints to formalise a session lifecycle:

```
POST /api/workouts/sessions/start  { planId? }       → { session }
POST /api/workouts/sessions/:id/end { notes? }        → { session, achievements }
GET  /api/workouts/sessions/:id                       → { session, sets[] }
GET  /api/workouts/sessions?from&to&page&limit        → { sessions[] }
```

Migration `008_workout_sessions.sql` if no table exists yet (table:
`id, user_id, plan_id?, started_at, ended_at?, notes?, status`).

`POST /sets/complete` already exists — it now writes against the
session row.

#### A-BE-5 — Nutrition goals
Tiny endpoint pair backed by `user_preferences.notification_prefs.nutrition`
or a dedicated `nutrition_goals` table. Either works; pick the simpler
JSONB extension to skip a migration.

```
GET   /api/nutrition/goals
PATCH /api/nutrition/goals
```

### A · Frontend tasks

#### A-FE-1 — Exercise library
`frontend/src/pages/app/workouts/ExerciseLibraryPage.tsx`:
- Sticky filter rail (type, muscle, equipment) + search.
- 4-col grid of `<ExerciseCard>` (image, name, muscle, equipment chip).
- Click → exercise detail dialog (Sheet on mobile, Dialog on desktop).
- Pagination via cursor or page number.

#### A-FE-2 — Exercise detail
`<ExerciseDetailDialog>` with tabs: Overview, Instructions, Muscles
worked (anatomy svg with hot-spots), Variations, Video.

#### A-FE-3 — Workout plans
`frontend/src/pages/app/workouts/PlansPage.tsx` (USER + TRAINER):
- Tabs: Mine, Assigned, Library (templates).
- `<PlanCard>` with calendar dots showing scheduled days.
- TRAINER role sees a "+ Create plan" button → wizard:
  - Step 1: name, description.
  - Step 2: weekly schedule (which days).
  - Step 3: per-day exercises (drag-drop reorder).
  - Submit → `POST /workouts/plans`.

#### A-FE-4 — Workout session screen
`frontend/src/pages/app/workouts/SessionPage.tsx`. Mobile-first.

Flow:
1. Tap "Start workout" on a plan card → `POST /sessions/start`.
2. Card stack of exercises; current card front-and-centre.
3. Each exercise: target sets/reps/weight; tap a set → log via
   `POST /sets/complete` with optimistic ✓ animation.
4. Rest timer between sets (configurable).
5. End → `POST /sessions/:id/end` → success screen with achievements
   unlocked.

Reuse `<HrZonesStrip>` and `<AnimatedNumber>` from earlier sprints.

#### A-FE-5 — Nutrition log page
`frontend/src/pages/app/nutrition/NutritionPage.tsx`:
- Macro ring header (calories spent vs goal + protein/carbs/fat
  rings) using `/nutrition/summary` and `/nutrition/goals`.
- Tabs by meal: Breakfast / Lunch / Dinner / Snacks.
- "+ Add food" → `<FoodSearchDialog>` → search via
  `GET /nutrition/foods` → pick → set servings → submit
  `POST /nutrition/logs`.
- Each log row → swipe-to-delete on mobile, trash icon on desktop.
- Day-picker in header.

#### A-FE-6 — Custom food creation
`<CreateFoodDialog>` for "Can't find your food?" path. Form: name +
serving size + macros → `POST /nutrition/foods`.

#### A-FE-7 — Nutrition goals editor
Settings sub-page (`/app/settings/nutrition`) — sliders for daily
calories + macros → `PATCH /nutrition/goals`. Live preview of the
macro ring.

#### A-FE-8 — Workouts dashboard widget
Adds a "Today's workout" card to `/app/dashboard` showing the next
scheduled session (from assigned plans). One-tap to start.

### A · Acceptance checklist

- [ ] All 5 BE additions implemented with Zod + audit log + RBAC.
- [ ] Library filters + search debounce-safe (≥250 ms) and reflect in
      the URL.
- [ ] Plan wizard handles 1–7 day schedules and reorderable exercises.
- [ ] Session screen logs sets in real-time and finishes with the
      achievements list animation.
- [ ] Nutrition logs immediately update macros on top.
- [ ] Custom food creation works without leaving the day view.
- [ ] All copy is honest (no fake "popular foods" lists with fake
      counts; show real `is_popular` badge from backend if available).
- [ ] DoD ticked.

---

## Member B — Goals + Achievements + Notifications

### B · Backend tasks

#### B-BE-1 — `GET /api/goals/recommendations`
New controller `goalController.getRecommendationsController`. Logic:
- Read user's last 30 days of activities + steps + weight trend.
- Compare to defaults (10 000 steps/day, 8 glasses/day, 5 workouts/week).
- Return up to 5 suggestions: `{ type, target_value, unit, period,
  rationale }`.

Pure read — no migration. Use existing models.

> All other goals/achievements/notifications endpoints are already
> shipped. B's BE work is mostly verifying the audit log catches
> notification sends and goal milestones (it does).

### B · Frontend tasks

#### B-FE-1 — Goals page
`frontend/src/pages/app/goals/GoalsPage.tsx`:
- Summary strip: active, completed this month, longest streak
  (computed from achievements + goal-history).
- Tabs: Active, Completed, Suggested.
- Active tab → list of `<GoalCard>` with progress ring + sparkline.
- Suggested tab → cards from `/goals/recommendations` with "Adopt"
  button (one-tap `POST /goals`).
- "+ New goal" button opens `<GoalWizard>`.

#### B-FE-2 — `<GoalCard>`
Animated ring (`react-circular-progressbar`) with delta vs yesterday.
Click → goal detail page with daily history bar chart.

#### B-FE-3 — Goal wizard
`<GoalWizard>` `<Dialog>` with 3 steps:

1. Type: Steps / Distance / Calories / Workouts / Sleep / Water /
   Weight / Custom — emoji-tile picker.
2. Target: numeric input + unit + period (Daily/Weekly/Monthly).
3. Schedule: starts on / ends on (optional).

Submit → `POST /goals`. Optimistic insert into the list.

#### B-FE-4 — Achievements gallery
`frontend/src/pages/app/achievements/AchievementsPage.tsx`:
- Top hero strip: current level (sum of unlocked badge weights),
  next badge teaser, longest streak.
- Filter: All / Unlocked / Locked.
- Grid of `<BadgeCard>` (5-tier coloured rim) — locked = greyscale
  silhouette + "How to unlock" tooltip from `criteria`.
- Click an unlocked badge → modal with date earned + share button.

Data sources: `/achievements/badges` (catalog) +
`/achievements/me` (unlocked rows). Server-render the catalog with
`staleTime: Infinity`.

#### B-FE-5 — Notification centre
`frontend/src/pages/app/notifications/NotificationsPage.tsx`:
- Tabs by type: All / Achievements / Goals / Social / Coach / System.
- Group by day (Today / Yesterday / This week / Earlier).
- Row: avatar/icon, title, body, relative time, unread dot.
- Bulk actions: "Mark all read", "Delete all".
- Infinite scroll (`useInfiniteQuery` over
  `GET /notifications?page=N`).
- Empty state per tab.

#### B-FE-6 — Topbar notification popover
`<NotificationPopover>` triggered by the bell. Shows the 5 newest
unread + "View all" link. Click an item → mark as read +
deep-link to its source (e.g. challenge page, goal detail).

Live unread badge count comes from `GET /notifications/unread-count`
(refetch every 60 s; invalidate on any `markRead` mutation).

#### B-FE-7 — Toast bus on goal/achievement/notification deltas
After `endActivity`, `completeSet`, or any mutation that returns
`achievements[]` or `goals[]`, fire success toasts via `sonner`:

> "🎉 Achievement unlocked: 5K Pioneer"
> "🎯 Goal hit: 10 000 steps today"

Centralise in `frontend/src/lib/notify.ts` so everyone uses the same
copy and animation.

#### B-FE-8 — Goal/achievement dashboard widgets
- Add a "Goals" card to dashboard showing rings of the top-3 active
  goals + "+ Set goal" CTA.
- Add a "Recent achievements" card showing the 3 newest unlocked
  badges.

(These extend the dashboard built in Sprint 2; the Sprint 2 placeholder
`<GoalsCard>` already exists — replace its content here.)

### B · Acceptance checklist

- [ ] `/goals/recommendations` ships with audit log + rate limiting.
- [ ] Goal wizard creates, lists, edits, deactivates correctly.
- [ ] Adopting a suggested goal moves it to the Active tab without a
      page reload.
- [ ] Achievement page's "Locked" view explains how to unlock.
- [ ] Bell popover, page, and unread badge stay perfectly in sync.
- [ ] Toast bus fires for each of the 3 sources without duplicate
      toasts when an action unlocks multiple things.
- [ ] DoD ticked.

---

## Cross-member integration points

| Asset | Owner | Used by |
|---|---|---|
| `lib/notify.ts` (toast bus) | B | A's `endActivity`, `completeSet`, `logMeal` |
| `lib/api/workouts.api.ts` | A | B's "Today's workout" widget on dashboard (optional) |
| `lib/api/goals.api.ts` (extended) | B | A's session screen ("Goals updated" message) |
| `<BadgeCard>`, `<GoalCard>` | B | A's session success screen |

---

## Independence check

- A's vertical (workouts + nutrition) demoes without B's PRs:
  achievements that should fire on `endActivity` show via the existing
  Sprint 3 toast (no `lib/notify` dependency yet — fall back to a
  basic `toast.success`).
- B's vertical (goals + achievements + notifications) demoes without
  A's PRs: goals are tested with manual `POST /goals` + the existing
  step-based seed data + `/goals/check-progress`.
- Both extend the dashboard from Sprint 2 — coordinate via two small
  PRs, not one giant one.

---

## Sprint 4 Definition of Done

A user can:

1. Browse the exercise library, filter to "Push, Chest, No
   equipment", open a card and see real instructions.
2. As a TRAINER → build a 3-day plan and assign it to a client.
3. As a USER → start a session for an assigned plan, log a few sets,
   end the session, see real achievements unlock.
4. Search foods, log breakfast, see macros update; create a custom
   food.
5. Open Goals → adopt a recommendation → record an activity that
   advances it → see the toast + goal card animate.
6. Open Achievements → flip between Locked and Unlocked → click a
   locked one to read its criteria.
7. See the bell badge update in real-time after a friend reaction
   (Sprint 5 wires the social side, but a manual notification insert
   should ride the existing pipeline today).
