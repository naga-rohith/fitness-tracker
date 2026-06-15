# Sprint 3 — Activities + Health logging

> **Theme:** Capture and visualise the data the rest of the app feeds
> on. Live activity recording with route map, full activity history
> with filtering + export, and the four health-logging surfaces
> (weight, water, sleep, heart-rate trends).

**Duration:** ~1 week
**Milestone:** M3 — A user can record, log, and review every metric
the platform supports.

---

## §0 — Backend Audit (Day 0, both members, ~1 hour)

### Activities

| Endpoint | Body / Query | Returns | Status |
|---|---|---|---|
| `GET /api/activities?from&to&type&page&limit` | filters | `{ activities[], total, page, limit }` | ⚠️ exists; **add filtering + pagination** (Member A backend task) |
| `POST /api/activities/start` | `{ type, started_at? }` | `{ activity }` | ✅ |
| `POST /api/activities/end` | `{ activityId, ended_at?, distance_m?, calories?, notes? }` | `{ activity, achievements[], goals[] }` | ✅ |
| `GET /api/activities/:id` | — | `{ activity, route?, samples? }` | ❌ Member A backend task |
| `GET /api/activities/:id/route` | — | `{ points: [{ ts, lat, lng }] }` | ✅ |
| `POST /api/activities/:id/route` | `{ points: [...] }` | `{ count }` | ❌ Member A backend task |
| `GET /api/activities/types` | — | `{ types: ['RUN','WALK','CYCLE',...] }` | ❌ Member A backend task |
| `POST /api/activities/mock` (DEV) | `{ type, durationMin? }` | `{ activity }` | ✅ |

### Health logging

| Endpoint | Body / Query | Returns | Status |
|---|---|---|---|
| `GET /api/health/weight?from&to` | range | `{ entries: [{ date, weight_kg, body_fat? }] }` | ❌ Member B backend task |
| `POST /api/health/weight` | `{ weight_kg, body_fat?, recorded_at? }` | `{ entry }` | ✅ |
| `GET /api/health/water?date` | day | `{ ml, glasses, goal_ml }` | ❌ Member B backend task |
| `POST /api/health/water` | `{ amount_ml, recorded_at? }` | `{ entry, day_total }` | ✅ |
| `GET /api/health/sleep?from&to` | range | `{ entries: [{ date, duration_min, score?, stages? }] }` | ❌ Member B backend task |
| `POST /api/health/sleep` | `{ start, end, score?, stages? }` | `{ entry }` | ✅ |
| `GET /api/health/heart-rate?from&to&granularity` | range | `{ samples: [{ ts, bpm, source }] }` | ❌ Member B backend task |
| `POST /api/health/heart-rate` | `{ bpm, recorded_at? }` | `{ sample }` | ✅ |
| `GET /api/health/hr-zones` | — | `{ max_hr, resting_hr, zones }` | ✅ |

> The "POST" sides exist already; the missing pieces are the GET-with-
> range read endpoints needed to draw history charts. The seed data and
> hourly-simulator already populate enough rows to test with.

---

## Member A — Activities (record + history + detail)

### A · Backend tasks

#### A-BE-1 — `GET /api/activities` filtering + pagination
Update `activityController.listActivities`:
- Accept `?from=ISO&to=ISO&type=ACTIVITY_TYPE&page=1&limit=20`.
- Validate via `activitySchema.list` (Zod).
- SQL: parameterised `WHERE user_id = $1 [AND type = $2] [AND started_at >= $3] [AND started_at <= $4] ORDER BY started_at DESC LIMIT $5 OFFSET $6`.
- Total count via second query (or `COUNT(*) OVER()`).
- Response: `{ activities, total, page, limit }`.

#### A-BE-2 — `GET /api/activities/:id` detail
Returns the activity row + last route point + sample summary (count,
avg HR, max HR). 404 if not owner. Uses existing `activityModel`.

#### A-BE-3 — `POST /api/activities/:id/route` upload route points
Accepts `{ points: [{ ts, lat, lng, elev?, speed_mps? }] }` (max 50k
points, Zod validation). Bulk-inserts into the time-series route
table. Owner-only. Returns `{ count }`.

#### A-BE-4 — `GET /api/activities/types`
Static enum from `backend/src/types/index.ts` — wraps in `{ types }`.
Cache for 24 h with `Cache-Control: public, max-age=86400`.

> All four endpoints get rate limiting + audit log entries by reusing
> the existing middleware stack.

### A · Frontend tasks

#### A-FE-1 — Activities list
`frontend/src/pages/app/activities/ActivitiesPage.tsx`:
- Header KPIs (this week steps, distance, time, kcal) from
  `/health/dashboard` + `/health/trends?period=week`.
- Filter rail: type chips, date range, sort.
- Animated list (`<StaggerList>`) of `<ActivityRow>` cards.
- Pagination (page-numbered, default `limit=20`).
- "Export to Excel" button uses the Sprint 2 `useExportToExcel` hook.
- Empty state: "No activities yet — Record your first activity".

#### A-FE-2 — `<ActivityRow>` + map thumbnail
`frontend/src/components/activities/ActivityRow.tsx`. Left column:
type icon + name + date. Middle: distance, duration, pace, kcal.
Right: leaflet mini-map (lazy-loaded; placeholder gradient if no
route). Hover = lift + shadow.

#### A-FE-3 — Activity detail
`frontend/src/pages/app/activities/ActivityDetailPage.tsx`. Tabs:

- **Summary** — large KPI grid + start/end timestamps + notes.
- **Map** — full-bleed `react-leaflet` map of route polyline, tinted
  by speed quintile.
- **Charts** — pace over time, HR over time, elevation over time.

Uses A-BE-2 + A-BE-3 endpoints + the existing `/route` endpoint.

#### A-FE-4 — Live record screen
`frontend/src/pages/app/activities/RecordActivityPage.tsx`. Mobile-first.

Flow:
1. Activity-type carousel (`/activities/types`) → tap → `POST /activities/start`.
2. Live cards: timer, distance, pace, HR, calories. Animated count-up.
3. Map polyline drawn from `navigator.geolocation.watchPosition`
   (1 Hz). Buffer points; flush every 30 s via
   `POST /activities/:id/route`.
4. Pause / resume / lap controls.
5. Stop → confirm modal → `POST /activities/end` → success screen
   showing achievements unlocked & goal progress (the response array).

Stub HR with the simulator if no device is connected. Always show a
clear "Permission required" empty state if geolocation is denied.

#### A-FE-5 — `useGeoTracker` hook
`frontend/src/hooks/useGeoTracker.ts` — wraps `watchPosition`,
calculates distance via Haversine, exposes `points`, `distance`,
`pace`, `start/pause/resume/stop`.

#### A-FE-6 — Activity-type registry
`frontend/src/lib/activity-types.ts` — maps each type to:
`{ icon, label, color, kcalPerMin, paceLabel }`. Used by the row,
detail, and record pages so adding a new type is one-line.

### A · Acceptance checklist

- [ ] All 4 BE additions implemented + Zod-validated + audit-logged.
- [ ] List page paginates and filters correctly with the real backend.
- [ ] Excel export honours current filters.
- [ ] Detail page draws polyline + sample charts from the real
      endpoints.
- [ ] Record page works on mobile Chrome (Android) with real GPS.
- [ ] Reduced motion: route lines drawn instantly, no growing
      animation.
- [ ] Sprint 3 DoD ticked.

---

## Member B — Health logging (weight + water + sleep + heart-rate)

### B · Backend tasks

#### B-BE-1 — `GET /api/health/weight?from&to`
Read endpoint backed by existing `weight_logs` table.
- Default range = last 90 days.
- Returns ordered ASC for charting.

#### B-BE-2 — `GET /api/health/water?date`
Returns today's total ml + glass count + the user's water goal (from
`user_preferences.notification_prefs.water_goal_ml ?? 2000`).

#### B-BE-3 — `GET /api/health/sleep?from&to`
Read endpoint backed by `sleep_logs`. Includes `score`, `stages`
(JSONB) per night.

#### B-BE-4 — `GET /api/health/heart-rate?from&to&granularity`
Reads `heart_rate_samples`. `granularity` ∈ `raw|minute|hour|day`.
Use TimescaleDB continuous aggregates if present; otherwise
`time_bucket('1 minute', ts)` query. Validate range ≤ 30 days.

> All four read endpoints must include rate limiting and the existing
> audit log middleware.

### B · Frontend tasks

#### B-FE-1 — Health hub page
`frontend/src/pages/app/health/HealthPage.tsx`. Tabs: Weight, Water,
Sleep, Heart-rate. Tab state in URL (`?tab=…`).

#### B-FE-2 — Weight tracking
- Big current-weight card (latest entry) + delta vs goal.
- Line + scatter chart of last 90 days using B-BE-1.
- "Log weight" button → `<LogWeightDialog>` (`weight_kg`, optional
  `body_fat`) → `POST /health/weight` → invalidate query.

#### B-FE-3 — Water tracking
- Big mug visualisation: SVG `<path>` clip-path animated by Framer
  Motion as ml accumulate.
- 4 quick-add buttons (250 / 350 / 500 / 1000 ml) → `POST /health/water`.
- Day total + glass count from B-BE-2.
- Last 7 days bar chart on the right.

#### B-FE-4 — Sleep tracking
- Last night's hero card: total time + score ring +
  bed/wake timestamps + stages mini-chart.
- Calendar heatmap of last 30 days (intensity = score).
- Stages stacked bar chart on selected night.
- "Log sleep" dialog (start, end, score, stages).

#### B-FE-5 — Heart-rate tracking
- "Now" tile with last sample (auto-refresh 30 s).
- Today's HR over time area chart (granularity selector).
- HR zones donut for the selected period (reuses
  `<HrZonesStrip>` from Sprint 2).
- Resting HR trend (last 30 days, daily aggregate).

#### B-FE-6 — Reusable log dialogs
`frontend/src/components/health/`:
- `<LogWeightDialog />`
- `<LogWaterDialog />`
- `<LogSleepDialog />`
- `<LogHrDialog />`

Each is a `<Dialog>` with `react-hook-form` + Zod, optimistic update,
toast on success/error.

#### B-FE-7 — Health hub home & quick-action wiring
- Route at `/app/health` shows a 4-card overview that summarises each
  tab and links into the deeper view.
- Wire the dashboard FAB and the "Log…" buttons (Sprint 2) to open the
  appropriate dialog directly without leaving the dashboard.

### B · Acceptance checklist

- [ ] All 4 GET endpoints respond with paginated/range-filtered data.
- [ ] Each tab renders skeleton → real data → empty states without
      flicker.
- [ ] Logging immediately reflects in the relevant chart and on the
      dashboard.
- [ ] Mobile: tabs become a horizontal pill row; charts remain
      readable at 360 px.
- [ ] Dialogs are keyboard-navigable (Esc closes, Enter submits).
- [ ] DoD ticked.

---

## Cross-member integration points

| Asset | Owner | Used by |
|---|---|---|
| `lib/api/activities.api.ts` (extended) | A | B's dashboard FAB to navigate to record |
| `lib/api/health.api.ts` (extended) | B | A's record page (HR sampling display) |
| `components/charts/*` | shared | both pages reuse them |
| `useExportToExcel` (Sprint 2) | both | list pages & range exports |
| `<HrZonesStrip>` (Sprint 2) | B's HR tab + A's record page (live zone) |

---

## Independence check

- A's activity vertical can be demoed end-to-end without B's PRs:
  uses already-shipped POST endpoints + the new GET endpoints A owns.
- B's health vertical can be demoed without A's PRs: each tab is
  self-contained, dashboard cross-link is optional.
- Both still depend on the auth + dashboard shell from Sprints 1–2.

---

## Sprint 3 Definition of Done

A user can:

1. From the dashboard FAB → start a Run → take a 5-minute walk → stop
   → see the activity in the list, on the dashboard, and on the
   detail page with a real polyline.
2. Filter the list by `RUN` last 7 days → export to `.xlsx`.
3. Log weight twice in different days → see the line chart update.
4. Tap a glass icon four times → mug fills, daily total updates.
5. Log a sleep entry from last night → calendar heatmap lights up.
6. Open HR tab → see live samples (from
   `POST /integrations/simulate-hour`).
