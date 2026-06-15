import { Response } from 'express';
import { AuthRequest } from '../middlewares/authMiddleware';
import { successRes, errorRes } from '../utils/response';
import {
    insertConnection,
    getConnectionById,
    updateConnectionStatus,
    getClientsForProfessional,
    getProfessionalsForClient,
    isActiveConnection,
    insertFeedback,
    getFeedbackForUser,
    getTrainerDashboardSummary,
    ConnectionType,
    ConnectionStatus,
} from '../models/trainerModel';
import { dispatchNotification } from '../services/notificationService';

export const requestConnection = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const clientId = req.user!.id as string;
        const { professional_id, type } = req.body as {
            professional_id: string;
            type: ConnectionType;
        };

        if (clientId === professional_id) {
            errorRes(res, 400, 'You cannot connect to yourself');
            return;
        }

        const connection = await insertConnection(clientId, professional_id, type);

        await dispatchNotification({
            userId: professional_id,
            type: 'SYSTEM',
            title: 'New connection request',
            body: `A user has requested to connect with you as a ${type.toLowerCase()}.`,
            data: { connection_id: connection.id, client_id: clientId, type },
        });

        successRes(res, 201, { connection }, 'Connection request sent');
    } catch (error: any) {
        if (error.code === '23505') {
            errorRes(res, 409, 'A connection between these users already exists');
            return;
        }
        console.error('Request Connection Error:', error);
        errorRes(res, 500, 'Failed to send connection request');
    }
};

export const updateConnection = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const userId = req.user!.id as string;
        const connectionId = req.params.id as string;
        const { status } = req.body as { status: 'ACTIVE' | 'REVOKED' };

        const conn = await getConnectionById(connectionId);
        if (!conn) {
            errorRes(res, 404, 'Connection not found');
            return;
        }

        if (status === 'ACTIVE' && conn.professional_id !== userId) {
            errorRes(res, 403, 'Only the professional can accept the connection');
            return;
        }
        if (status === 'REVOKED' && conn.professional_id !== userId && conn.client_id !== userId) {
            errorRes(res, 403, 'You are not part of this connection');
            return;
        }

        const updated = await updateConnectionStatus(connectionId, status as ConnectionStatus);

        if (status === 'ACTIVE' && updated) {
            await dispatchNotification({
                userId: conn.client_id,
                type: 'SYSTEM',
                title: 'Connection accepted',
                body: 'Your professional connection has been accepted.',
                data: { connection_id: connectionId, professional_id: conn.professional_id },
            });
        }

        successRes(res, 200, { connection: updated }, `Connection ${status.toLowerCase()}`);
    } catch (error) {
        console.error('Update Connection Error:', error);
        errorRes(res, 500, 'Failed to update connection');
    }
};

export const listClients = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const professionalId = req.user!.id as string;
        const clients = await getClientsForProfessional(professionalId);
        successRes(res, 200, { clients, count: clients.length }, 'Clients fetched');
    } catch (error) {
        console.error('List Clients Error:', error);
        errorRes(res, 500, 'Failed to fetch clients');
    }
};

export const listMyProfessionals = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const clientId = req.user!.id as string;
        const professionals = await getProfessionalsForClient(clientId);
        successRes(
            res,
            200,
            { professionals, count: professionals.length },
            'Professionals fetched',
        );
    } catch (error) {
        console.error('List Professionals Error:', error);
        errorRes(res, 500, 'Failed to fetch professionals');
    }
};

export const addFeedback = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const authorId = req.user!.id as string;
        const { user_id, reference_type, reference_id, note } = req.body as {
            user_id: string;
            reference_type?: string | null;
            reference_id?: string | null;
            note: string;
        };

        const isConnected = await isActiveConnection(user_id, authorId);
        if (!isConnected) {
            errorRes(res, 403, 'You must have an active professional connection with this user to leave feedback');
            return;
        }

        const feedback = await insertFeedback(
            user_id,
            authorId,
            reference_type ?? null,
            reference_id ?? null,
            note,
        );

        await dispatchNotification({
            userId: user_id,
            type: 'SYSTEM',
            title: 'New feedback from your professional',
            body: note.length > 120 ? `${note.slice(0, 117)}...` : note,
            data: {
                feedback_id: feedback.id,
                author_id: authorId,
                reference_type: reference_type ?? null,
                reference_id: reference_id ?? null,
            },
        });

        successRes(res, 201, { feedback }, 'Feedback added successfully');
    } catch (error) {
        console.error('Add Feedback Error:', error);
        errorRes(res, 500, 'Failed to add feedback');
    }
};

/**
 * GET /api/trainer/dashboard-summary
 * Counts + recent clients for the logged-in TRAINER / PROVIDER / ADMIN.
 * Used by the dashboard's role-aware "Your clients" block.
 */
export const dashboardSummary = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const professionalId = req.user!.id as string;
        const summary = await getTrainerDashboardSummary(professionalId);
        successRes(res, 200, summary, 'Trainer dashboard summary fetched');
    } catch (error) {
        console.error('Trainer Dashboard Summary Error:', error);
        errorRes(res, 500, 'Failed to fetch trainer dashboard summary');
    }
};

export const listFeedback = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const requesterId = req.user!.id as string;
        const requesterRole = req.user!.role as string;
        const queryUserId = (req.query as any).user_id as string | undefined;
        const referenceId = (req.query as any).reference_id as string | undefined;

        let targetUserId = queryUserId ?? requesterId;

        if (targetUserId !== requesterId) {
            const isPrivileged = ['TRAINER', 'PROVIDER', 'ADMIN'].includes(requesterRole);
            if (!isPrivileged) {
                errorRes(res, 403, 'You can only view your own feedback');
                return;
            }
            const isConnected = await isActiveConnection(targetUserId, requesterId);
            if (!isConnected && requesterRole !== 'ADMIN') {
                errorRes(res, 403, 'No active connection with this client');
                return;
            }
        }

        const items = await getFeedbackForUser(targetUserId, referenceId);
        successRes(res, 200, { feedback: items, count: items.length }, 'Feedback fetched');
    } catch (error) {
        console.error('List Feedback Error:', error);
        errorRes(res, 500, 'Failed to fetch feedback');
    }
};
