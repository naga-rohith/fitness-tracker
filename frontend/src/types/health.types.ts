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
