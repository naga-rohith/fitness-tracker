-- Goals are read on every dashboard refresh and on every activity-end hook.
-- Compound index covers the common WHERE clause: user_id + active.

CREATE INDEX IF NOT EXISTS idx_goals_active_lookup
    ON goals (user_id, active, type, period);
