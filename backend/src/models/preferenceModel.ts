import pool from '../config/db';

export interface UserPreferences {
    user_id: string;
    theme: 'light' | 'dark' | 'system';
    palette: 'default' | 'forest' | 'ocean' | 'sunset';
    units: 'METRIC' | 'IMPERIAL';
    notification_prefs: Record<string, unknown>;
    updated_at: string;
}

// Explicit `| undefined` on each field so this stays compatible with
// `exactOptionalPropertyTypes: true` (the type Zod's `.optional()` emits).
export type PreferencesUpdate = {
    theme?: UserPreferences['theme'] | undefined;
    palette?: UserPreferences['palette'] | undefined;
    units?: UserPreferences['units'] | undefined;
    notification_prefs?: UserPreferences['notification_prefs'] | undefined;
};

// Defaults match the CHECK constraints in 007_user_preferences.sql
export const DEFAULT_PREFERENCES: Omit<UserPreferences, 'user_id' | 'updated_at'> = {
    theme: 'system',
    palette: 'default',
    units: 'METRIC',
    notification_prefs: {},
};

export const getPreferencesByUserId = async (
    userId: string,
): Promise<UserPreferences | null> => {
    const query = `SELECT * FROM user_preferences WHERE user_id = $1;`;
    const result = await pool.query<UserPreferences>(query, [userId]);
    return result.rows[0] || null;
};

/**
 * UPSERT: inserts defaults if no row exists, otherwise merges the partial
 * update into the existing row. Returns the full updated row.
 *
 * We use COALESCE on every column so a PATCH with only one field doesn't
 * wipe the others.
 */
export const upsertPreferences = async (
    userId: string,
    updates: PreferencesUpdate,
): Promise<UserPreferences> => {
    const query = `
        INSERT INTO user_preferences (
            user_id, theme, palette, units, notification_prefs
        )
        VALUES (
            $1,
            COALESCE($2, 'system'),
            COALESCE($3, 'default'),
            COALESCE($4, 'METRIC'),
            COALESCE($5, '{}'::jsonb)
        )
        ON CONFLICT (user_id) DO UPDATE SET
            theme              = COALESCE(EXCLUDED.theme,              user_preferences.theme),
            palette            = COALESCE(EXCLUDED.palette,            user_preferences.palette),
            units              = COALESCE(EXCLUDED.units,              user_preferences.units),
            notification_prefs = COALESCE(EXCLUDED.notification_prefs, user_preferences.notification_prefs),
            updated_at         = NOW()
        RETURNING *;
    `;

    const values = [
        userId,
        updates.theme ?? null,
        updates.palette ?? null,
        updates.units ?? null,
        updates.notification_prefs ? JSON.stringify(updates.notification_prefs) : null,
    ];

    const result = await pool.query<UserPreferences>(query, values);
    // UPSERT with `RETURNING *` always produces exactly one row,
    // so the non-null assertion is safe here.
    return result.rows[0]!;
};

/**
 * Convenience: fetch existing preferences, or create-then-return defaults
 * if the user has no row yet. Used by `GET /api/users/me/preferences`.
 */
export const getOrCreatePreferences = async (
    userId: string,
): Promise<UserPreferences> => {
    const existing = await getPreferencesByUserId(userId);
    if (existing) return existing;
    return upsertPreferences(userId, {});
};
