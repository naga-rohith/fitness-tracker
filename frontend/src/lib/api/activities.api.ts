import { api, unwrap } from './client';
import type { Activity } from '@/types/health.types';
import type {
    ActivityDetail,
    ActivityListFilters,
    ActivityListResponse,
    ActivityType,
    RoutePoint,
} from '@/types/activity.types';

export const activitiesApi = {
    /**
     * `list` accepts the back-end's full filter set. Undefined values are
     * stripped client-side so we never send an empty `type=` to the server.
     */
    async list(params: ActivityListFilters = {}) {
        const cleaned: Record<string, unknown> = {};
        for (const [k, v] of Object.entries(params)) {
            if (v !== undefined && v !== '') cleaned[k] = v;
        }
        const res = await api.get('/activities', { params: cleaned });
        return unwrap<ActivityListResponse>(res);
    },

    /**
     * Convenience wrapper used by the dashboard's "Recent activities" list,
     * which only needs a small unfiltered page. Returns the older
     * `{ activities, total? }` shape for backwards compatibility.
     */
    async recent(page = 1, limit = 5): Promise<{ activities: Activity[]; total?: number }> {
        const res = await this.list({ page, limit });
        return { activities: res.activities, total: res.pagination.total };
    },

    async getById(id: string) {
        const res = await api.get(`/activities/${id}`);
        return unwrap<{ activity: ActivityDetail }>(res).activity;
    },

    async getTypes() {
        const res = await api.get('/activities/types');
        return unwrap<{ types: ActivityType[] }>(res).types;
    },

    /** Used at the start of a recording — gets back the new activity id. */
    async start(type: ActivityType) {
        const res = await api.post('/activities/start', { type });
        return res.data.activityId as string;
    },

    /**
     * Bulk-upload a batch of GPS samples mid-recording. Called every ~30s by
     * `useGeoTracker` so a dropped connection loses at most one batch.
     */
    async uploadRoute(activityId: string, points: RoutePoint[]) {
        const res = await api.post(`/activities/${activityId}/route`, { points });
        return unwrap<{ activity_id: string; received: number; inserted: number }>(res);
    },

    /** End the activity once the user stops recording. */
    async end(activityId: string, payload: {
        duration_s: number;
        samples: Array<{ ts: string; lat: number; lng: number; hr?: number }>;
    }) {
        const res = await api.post(`/activities/${activityId}/end`, payload);
        return unwrap<{ activity: ActivityDetail }>(res).activity;
    },
};
