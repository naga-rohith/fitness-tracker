import pool from '../config/db';

export type ConnectionStatus = 'PENDING' | 'ACTIVE' | 'REVOKED';
export type ConnectionType = 'TRAINER' | 'PROVIDER';

export interface ProfessionalConnection {
    id: string;
    client_id: string;
    professional_id: string;
    type: ConnectionType;
    status: ConnectionStatus;
    created_at: Date;
}

export interface FeedbackNote {
    id: string;
    user_id: string;
    author_id: string;
    reference_type: string | null;
    reference_id: string | null;
    note: string;
    created_at: Date;
}

export const insertConnection = async (
    clientId: string,
    professionalId: string,
    type: ConnectionType,
): Promise<ProfessionalConnection> => {
    const sql = `
        INSERT INTO professional_connections (client_id, professional_id, type, status)
        VALUES ($1, $2, $3, 'PENDING')
        RETURNING *;
    `;
    const result = await pool.query<ProfessionalConnection>(sql, [
        clientId,
        professionalId,
        type,
    ]);
    return result.rows[0]!;
};

export const getConnectionById = async (
    id: string,
): Promise<ProfessionalConnection | null> => {
    const result = await pool.query<ProfessionalConnection>(
        `SELECT * FROM professional_connections WHERE id = $1;`,
        [id],
    );
    return result.rows[0] ?? null;
};

export const updateConnectionStatus = async (
    id: string,
    status: ConnectionStatus,
): Promise<ProfessionalConnection | null> => {
    const sql = `
        UPDATE professional_connections SET status = $1
        WHERE id = $2 RETURNING *;
    `;
    const result = await pool.query<ProfessionalConnection>(sql, [status, id]);
    return result.rows[0] ?? null;
};

export const getClientsForProfessional = async (
    professionalId: string,
): Promise<Array<{ connection_id: string; status: ConnectionStatus; type: ConnectionType; client: { id: string; name: string; email: string } }>> => {
    const sql = `
        SELECT pc.id AS connection_id, pc.status, pc.type,
               json_build_object('id', u.id, 'name', u.name, 'email', u.email) AS client
        FROM professional_connections pc
        JOIN users u ON u.id = pc.client_id
        WHERE pc.professional_id = $1
        ORDER BY pc.created_at DESC;
    `;
    const result = await pool.query(sql, [professionalId]);
    return result.rows;
};

export const getProfessionalsForClient = async (
    clientId: string,
): Promise<Array<{ connection_id: string; status: ConnectionStatus; type: ConnectionType; professional: { id: string; name: string; email: string; role: string } }>> => {
    const sql = `
        SELECT pc.id AS connection_id, pc.status, pc.type,
               json_build_object('id', u.id, 'name', u.name, 'email', u.email, 'role', u.role) AS professional
        FROM professional_connections pc
        JOIN users u ON u.id = pc.professional_id
        WHERE pc.client_id = $1
        ORDER BY pc.created_at DESC;
    `;
    const result = await pool.query(sql, [clientId]);
    return result.rows;
};

export const isActiveConnection = async (
    clientId: string,
    professionalId: string,
): Promise<boolean> => {
    const sql = `
        SELECT 1 FROM professional_connections
        WHERE client_id = $1 AND professional_id = $2 AND status = 'ACTIVE'
        LIMIT 1;
    `;
    const result = await pool.query(sql, [clientId, professionalId]);
    return result.rows.length > 0;
};

export const insertFeedback = async (
    userId: string,
    authorId: string,
    referenceType: string | null,
    referenceId: string | null,
    note: string,
): Promise<FeedbackNote> => {
    const sql = `
        INSERT INTO feedback_notes (user_id, author_id, reference_type, reference_id, note)
        VALUES ($1, $2, $3, $4, $5) RETURNING *;
    `;
    const result = await pool.query<FeedbackNote>(sql, [
        userId,
        authorId,
        referenceType,
        referenceId,
        note,
    ]);
    return result.rows[0]!;
};

/* ============================================================================
 * Sprint 2 — Dashboard summary for trainer / provider dashboards
 * ========================================================================== */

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

export const getTrainerDashboardSummary = async (
    professionalId: string,
): Promise<TrainerDashboardSummary> => {
    // ---- Counts in a single round-trip --------------------------------------
    const countsSql = `
        SELECT
            (SELECT COUNT(*)::int FROM professional_connections
                WHERE professional_id = $1 AND status = 'ACTIVE') AS active_clients,
            (SELECT COUNT(*)::int FROM professional_connections
                WHERE professional_id = $1 AND status = 'PENDING') AS pending_requests,
            (SELECT COUNT(*)::int FROM professional_connections pc
                WHERE pc.professional_id = $1
                  AND pc.status = 'ACTIVE'
                  AND NOT EXISTS (
                    SELECT 1 FROM feedback_notes fn
                    WHERE fn.user_id = pc.client_id
                      AND fn.author_id = $1
                      AND fn.created_at > NOW() - INTERVAL '14 days'
                  )
            ) AS awaiting_feedback;
    `;
    const counts = await pool.query<{
        active_clients: number;
        pending_requests: number;
        awaiting_feedback: number;
    }>(countsSql, [professionalId]);

    // ---- Top 5 most-recently-active clients --------------------------------
    const recentSql = `
        SELECT u.id, u.name, MAX(a.started_at) AS last_activity_at
        FROM professional_connections pc
        JOIN users u ON u.id = pc.client_id
        LEFT JOIN activities a ON a.user_id = u.id
        WHERE pc.professional_id = $1 AND pc.status = 'ACTIVE'
        GROUP BY u.id, u.name
        ORDER BY MAX(a.started_at) DESC NULLS LAST
        LIMIT 5;
    `;
    const recent = await pool.query<{
        id: string;
        name: string;
        last_activity_at: string | null;
    }>(recentSql, [professionalId]);

    return {
        active_clients: counts.rows[0]?.active_clients ?? 0,
        pending_requests: counts.rows[0]?.pending_requests ?? 0,
        awaiting_feedback: counts.rows[0]?.awaiting_feedback ?? 0,
        recent_clients: recent.rows,
    };
};

export const getFeedbackForUser = async (
    userId: string,
    referenceId?: string,
): Promise<Array<FeedbackNote & { author: { id: string; name: string; role: string } }>> => {
    const sql = `
        SELECT fn.*,
               json_build_object('id', u.id, 'name', u.name, 'role', u.role) AS author
        FROM feedback_notes fn
        JOIN users u ON u.id = fn.author_id
        WHERE fn.user_id = $1
          ${referenceId ? 'AND fn.reference_id = $2' : ''}
        ORDER BY fn.created_at DESC;
    `;
    const params: any[] = [userId];
    if (referenceId) params.push(referenceId);
    const result = await pool.query(sql, params);
    return result.rows;
};
