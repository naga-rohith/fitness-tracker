-- ============================================================================
-- 007_user_preferences.sql
-- ----------------------------------------------------------------------------
-- Sprint 2 — Member A backend task.
-- Stores per-user UI + notification preferences so they round-trip the backend
-- and follow the user across devices/sessions instead of being locked to a
-- single browser's localStorage.
-- ============================================================================

CREATE TABLE IF NOT EXISTS user_preferences (
    user_id             UUID         PRIMARY KEY
                                     REFERENCES users(id) ON DELETE CASCADE,

    theme               VARCHAR(10)  NOT NULL DEFAULT 'system'
                                     CHECK (theme IN ('light', 'dark', 'system')),

    palette             VARCHAR(20)  NOT NULL DEFAULT 'default'
                                     CHECK (palette IN ('default', 'forest', 'ocean', 'sunset')),

    units               VARCHAR(10)  NOT NULL DEFAULT 'METRIC'
                                     CHECK (units IN ('METRIC', 'IMPERIAL')),

    notification_prefs  JSONB        NOT NULL DEFAULT '{}'::jsonb,

    updated_at          TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- Helpful index for JSONB lookups (e.g. "users who opted out of FRIEND_REQUEST notifs")
CREATE INDEX IF NOT EXISTS idx_user_preferences_notification_prefs
    ON user_preferences USING GIN (notification_prefs);
