# Fitness Tracking — Backend

A comprehensive fitness platform backend providing activity tracking, health
monitoring, workout planning, social features, achievements, goals, and trainer
tools. Built on **Express 5 + TypeScript + PostgreSQL (Neon) + TimescaleDB**.

## Quick start

```bash
cd backend
npm install
npm run migrate    # apply migrations to the database (idempotent)
npm run dev        # start dev server on http://localhost:5000
```

### Required environment variables (`backend/.env`)

```
DATABASE_URL=postgres://...
JWT_SECRET=replace_me_with_a_long_random_string
PORT=5000
LOG_LEVEL=info
```

## Project layout

```
backend/
├── migrations/          Versioned SQL migrations (run via npm run migrate)
└── src/
    ├── app.ts           Express app, route mounts, middlewares
    ├── server.ts        HTTP server bootstrap
    ├── config/db.ts     pg connection pool
    ├── controllers/     HTTP handlers (one per domain)
    ├── models/          Raw SQL functions (one per domain)
    ├── services/        Cross-domain business logic (notifications, achievements, goals)
    ├── middlewares/     auth, rbac, audit log, validate, rate limit, error handler
    ├── routes/          Express routers (one per domain)
    ├── schemas/         Zod request validation schemas
    ├── scripts/         Operational scripts (e.g. runMigrations.ts)
    ├── types/           Shared TypeScript types
    └── utils/           tokens, calculations, errors, logger, response
```

## API surface

Every endpoint below is rooted at `/api`. All write/read endpoints (except
`POST /auth/register` and `POST /auth/login`) require a `Bearer <accessToken>`
JWT in the `Authorization` header.

| Domain | Method & path | Notes |
|---|---|---|
| **Auth** | `POST /auth/register` | Email/password signup |
|  | `POST /auth/login` | Issue access + refresh JWTs |
|  | `POST /auth/refresh` | Rotate tokens |
|  | `POST /auth/logout` | Revoke refresh + blacklist access |
| **Users** | `POST /users/onboarding` | Complete profile (auto-logs starting weight) |
|  | `GET /users/me` | Current user profile |
|  | `PATCH /users/me` | Update profile |
|  | `POST /users/me/image` | Set profile image (URL or base64) |
|  | `POST /users/trainers` *(ADMIN)* | Create a TRAINER account |
| **Activities** | `POST /activities/start` | Begin a workout |
|  | `POST /activities/:id/end` | Finalise (samples + polyline + calories) — triggers achievement + goal evaluation. Owner-only. |
|  | `GET /activities` | Paginated history |
|  | `GET /activities/:id/route` | GeoJSON LineString of GPS samples |
|  | `POST /activities/mock-simulate` | Generate a fake activity with synthetic GPS samples |
| **Health** | `GET /health/dashboard` | Today's metrics (steps, water, sleep, weight) |
|  | `POST /health/weight` | Log weight |
|  | `POST /health/water` | Log water intake (ml) |
|  | `POST /health/sleep` | Log a sleep session |
|  | `GET /health/trends?period=` | today / selected_day / week / month / year |
|  | `GET /health/hr-zones` | Compute the 5 heart-rate zones from profile (max_hr or DOB-derived) |
| **Workouts** | `GET /workouts/library` | Exercise catalogue |
|  | `POST /workouts/plans` *(TRAINER+)* | Create a plan with exercises |
|  | `POST /workouts/assign` *(TRAINER+)* | Assign plan to a user (notifies the user) |
|  | `POST /workouts/sets/complete` | Log completed reps/weight (triggers achievement evaluation) |
| **Social** | `POST /social/friends/request` | Send friend request (notifies receiver) |
|  | `PATCH /social/friends/:id/status` | ACCEPT / REJECT (notifies on accept) |
|  | `GET /social/friends` | Accepted friends list |
|  | `POST /social/feed` | Create a feed post |
|  | `GET /social/feed` | Friends' activity feed (paginated) |
|  | `POST /social/feed/:id/react` | Like / Fire / Clap / Trophy. Switching reactions is now supported. |
|  | `POST /social/feed/:id/comment` | Comment on a post (notifies author) |
| **Challenges** | `POST /challenges` | Create a challenge (1–30 days max) |
|  | `POST /challenges/:id/join` | Join a challenge (notifies creator) |
|  | `GET /challenges/:id/leaderboard` | Ranked entries |
| **Integrations** | `GET /integrations/providers` | List supported mock wearables |
|  | `POST /integrations/mock-connect` | Pair a mock device |
|  | `POST /integrations/simulate-hour` | Generate one hour of mock telemetry — triggers achievement + goal evaluation |
| **Notifications** | `GET /notifications?unread=true&page=&limit=` | Paginated list with unread count |
|  | `GET /notifications/unread-count` | Quick badge count |
|  | `PATCH /notifications/:id/read` | Mark one as read |
|  | `PATCH /notifications/read-all` | Mark all as read |
|  | `DELETE /notifications/:id` | Delete |
| **Goals** | `POST /goals` | Create a goal (STEPS / DISTANCE / CALORIES / ACTIVE_MIN / WORKOUTS × DAILY / WEEKLY / MONTHLY) |
|  | `GET /goals` | List active goals with computed progress |
|  | `GET /goals/:id/progress` | Compute progress for one goal |
|  | `PATCH /goals/:id` | Update target / activate / deactivate |
|  | `DELETE /goals/:id` | Soft-deactivate |
|  | `POST /goals/check-progress` | Force-evaluate (also fires GOAL_REACHED notifications, deduped per 24h) |
| **Achievements** | `GET /achievements/badges` | Full badge catalogue (5 tiers × 5 categories) |
|  | `GET /achievements/me` | User's earned badges + raw stats |
|  | `POST /achievements/evaluate` | Force re-evaluation; returns newly earned badges |
|  | `POST /achievements/admin/badges` *(ADMIN)* | Add a custom badge |
| **Nutrition** | `GET /nutrition/foods?q=` | Search the foods catalogue |
|  | `POST /nutrition/foods` | Add a food (USER source by default; SYSTEM if ADMIN) |
|  | `POST /nutrition/logs` | Log a meal |
|  | `GET /nutrition/logs?date=YYYY-MM-DD` | Get a day's logs |
|  | `DELETE /nutrition/logs/:id` | Delete an entry |
|  | `GET /nutrition/summary?date=YYYY-MM-DD` | Total + per-meal macro breakdown |
| **Trainer / Provider** | `POST /trainer/connections/request` | Request to connect with a trainer/provider |
|  | `PATCH /trainer/connections/:id/status` | Accept (`ACTIVE`) or revoke |
|  | `GET /trainer/clients` *(TRAINER+/PROVIDER+/ADMIN)* | List clients |
|  | `GET /trainer/professionals` | List my trainers/providers |
|  | `POST /trainer/feedback` *(TRAINER+/PROVIDER+/ADMIN)* | Add a feedback note (requires active connection; notifies client) |
|  | `GET /trainer/feedback?user_id=&reference_id=` | Read feedback (own by default) |

## Background processes

| Hook | What it does |
|---|---|
| `endActivity` | Triggers `evaluateUserAchievements` and `checkGoalProgress` |
| `simulate-hour` | Same — keeps mock data flow honest |
| `completeSet` | Triggers achievement evaluation |
| `friend request / accept` | Dispatches `FRIEND_REQUEST` / `FRIEND_ACCEPTED` notification |
| `react / comment` | Dispatches `SOCIAL_REACTION` to post author |
| `challenge join` | Dispatches `CHALLENGE_UPDATE` to creator |
| `assign plan / give feedback` | Dispatches `SYSTEM` notification to user |

## Migrations

`npm run migrate` runs every `.sql` file in `backend/migrations/` once,
tracking applied filenames in a `schema_migrations` table.

| Migration | Purpose |
|---|---|
| `001_fix_unique_constraints.sql` | Drops accidentally-broad `UNIQUE` constraints on `friendships`, `professional_connections`, `user_achievements` |
| `002_friendship_status_alignment.sql` | Allows `BLOCKED` alongside existing `REJECTED` value |
| `003_notification_indexes.sql` | Partial index for unread queries + GIN index on `data` JSONB |
| `004_goals_progress_index.sql` | Compound index for hot-path goal lookups |
| `005_seed_badges.sql` | Inserts the default 5-tier × 5-category badge catalogue |
| `006_seed_exercises.sql` | Inserts a starter exercise library |

## Validation, rate limiting, audit log

* **Validation**: All write endpoints in new modules use [Zod](https://zod.dev/) schemas via `validateBody / validateQuery / validateParams`. Errors are returned as `{ status: "error", message: "Validation failed", error: [{ path, message }] }`.
* **Rate limiting**: `apiLimiter` (100 req/min) applies to everything under `/api`. `authLimiter` (10 attempts / 15 min, only counts failures) protects `/api/auth/*`.
* **Audit logging**: A request-scoped middleware writes one row per response into the existing `audit_logs` table via a Winston transport, capturing user_id, route, status_code, ip, user-agent and duration_ms.

## Out of scope (intentional)

* OAuth (`/auth/oauth/:provider`) — left for a separate PR.
* Real-time WebSockets — REST polling is used instead. The notification service is structured so adding socket.io later is a one-file change.
* Redis cache — in-memory rate limiter and direct DB reads are used. Easy to upgrade later.
