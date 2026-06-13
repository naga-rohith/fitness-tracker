-- Partial index dramatically speeds up the most common notification query
-- ("show me unread notifications") because it only stores rows where
-- read_at IS NULL.

CREATE INDEX IF NOT EXISTS idx_notifications_unread_only
    ON notifications (user_id, created_at DESC)
    WHERE read_at IS NULL;

CREATE INDEX IF NOT EXISTS idx_notifications_data_gin
    ON notifications USING gin (data);
