/* ============================================================================
 * Activity-related types (Sprint 3).
 *
 * The shared `Activity` summary type still lives in `health.types.ts` (it's
 * used by the dashboard's RecentActivities list). This file extends it with
 * the richer Detail + Sample + Pagination types the dedicated Activities
 * pages need.
 * ========================================================================== */

import type { Activity } from './health.types';

export type ActivityType =
    | 'RUN'
    | 'WALK'
    | 'CYCLE'
    | 'HIKE'
    | 'SWIM'
    | 'STRENGTH'
    | 'YOGA'
    | 'HIIT'
    | 'OTHER';

export interface ActivitySample {
    ts: string;
    lat: number;
    lng: number;
    hr: number;
    altitude_m: number;
    pace_s_per_km: number;
}

export interface ActivitySummary {
    sample_count: number;
    avg_hr: number | null;
    max_hr: number | null;
    has_route: boolean;
}

export interface ActivityDetail extends Activity {
    route_polyline: string | null;
    samples: ActivitySample[];
    summary: ActivitySummary;
}

export interface ActivityListPagination {
    page: number;
    limit: number;
    total: number;
    total_pages: number;
}

export interface ActivityListResponse {
    activities: Activity[];
    pagination: ActivityListPagination;
}

export interface ActivityListFilters {
    page?: number;
    limit?: number;
    type?: ActivityType;
    from?: string;
    to?: string;
}

export interface RoutePoint {
    ts: string;
    lat: number;
    lng: number;
    elev?: number;
    speed_mps?: number;
    hr?: number;
}
