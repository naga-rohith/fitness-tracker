/* ============================================================================
 * Backend response shapes for the Sprint 2 dashboard.
 * Loose-typed where the backend hasn't pinned down a contract — the charts
 * defensively render skeletons / empty states for missing fields.
 * ========================================================================== */

export interface HealthDashboard {
    date: string;
    water_ml: number | null;
    current_weight: number | null;
    steps: number | null;
    calories_burned: number | null;
    sleep: {
        total_min?: number;
        score?: number;
        deep_min?: number;
        light_min?: number;
        rem_min?: number;
    } | null;
}

export type TrendPeriod = 'today' | 'week' | 'month' | 'year';

export interface TrendDataPoint {
    date: string;
    steps?: number;
    calories_burned?: number;
    calories_active?: number;
    calories_resting?: number;
    sleep_min?: number;
    sleep_score?: number;
    distance_m?: number;
    avg_hr?: number;
}

export interface HealthTrends {
    period: TrendPeriod;
    dataPoints: TrendDataPoint[];
}

export interface HrZone {
    name: string;
    min: number;
    max: number;
}

export interface HrZones {
    max_hr: number | null;
    resting_hr: number | null;
    zones: {
        zone1: HrZone;
        zone2: HrZone;
        zone3: HrZone;
        zone4: HrZone;
        zone5: HrZone;
    };
}

export type GoalMetric =
    | 'STEPS'
    | 'DISTANCE'
    | 'CALORIES'
    | 'ACTIVE_MIN'
    | 'WORKOUTS';
export type GoalPeriod = 'DAILY' | 'WEEKLY' | 'MONTHLY';

export interface GoalProgress {
    id: string;
    metric: GoalMetric;
    period: GoalPeriod;
    target_value: number;
    current_value: number;
    progress_pct: number; // 0-100
    is_active: boolean;
    created_at?: string;
}

export interface Activity {
    id: string;
    user_id: string;
    type: string;
    source: string;
    started_at: string;
    ended_at: string | null;
    duration_s: number | null;
    distance_m: number | null;
    calories: number | null;
    avg_hr: number | null;
    max_hr: number | null;
}

/* ============================================================================
 * Sprint 3 — Health page response shapes
 *
 * One block per `GET /api/health/*` range endpoint. All date fields are plain
 * `YYYY-MM-DD` strings (see `pg` DATE parser override in `backend/config/db`).
 * ========================================================================== */

export interface HealthRange {
    from: string;
    to: string;
}

export interface WeightEntry {
    date: string;
    weight_kg: number;
    body_fat_pct: number | null;
    source: string;
    ts: string;
}

export interface WeightHistoryResponse {
    range: HealthRange;
    entries: WeightEntry[];
}

export interface WaterDayResponse {
    date: string;
    total_ml: number;
    goal_ml: number;
    glass_ml: number;
    glasses_consumed: number;
    goal_glasses: number;
    percent_complete: number;
}

export interface WaterHistoryEntry {
    date: string;
    total_ml: number;
    glasses: number;
    percent: number;
}

export interface WaterHistoryResponse {
    range: HealthRange;
    goal_ml: number;
    glass_ml: number;
    goal_glasses: number;
    entries: WaterHistoryEntry[];
}

export interface SleepSession {
    date: string;
    start_at: string;
    end_at: string;
    duration_min: number;
    score: number | null;
}

export interface SleepHistoryResponse {
    range: HealthRange;
    sessions: SleepSession[];
}

export type HrGranularity = 'raw' | 'hour' | 'day';

export interface HrPoint {
    bucket: string;
    hr_avg: number;
    hr_max: number;
    hr_min: number;
    sample_count: number;
}

export interface HeartRateHistoryResponse {
    range: HealthRange;
    granularity: HrGranularity;
    points: HrPoint[];
}

/* ----- Trainer + Admin dashboard summaries ------------------------------- */

export interface TrainerDashboardSummary {
    active_clients: number;
    pending_requests: number;
    awaiting_feedback: number;
    recent_clients: Array<{
        id: string;
        name: string;
        last_activity_at: string | null;
    }>;
}

export interface AdminDashboardSummary {
    total_users: number;
    active_users_7d: number;
    total_activities: number;
    recent_signups: Array<{
        id: string;
        name: string;
        created_at: string;
    }>;
    audit_event_count_24h: number;
}
