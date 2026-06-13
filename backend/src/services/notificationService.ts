import { insertNotification, NotificationType, Notification } from '../models/notificationModel';

export interface DispatchOptions {
    userId: string;
    type: NotificationType;
    title: string;
    body?: string;
    data?: Record<string, unknown>;
}

export const dispatchNotification = async (
    opts: DispatchOptions,
): Promise<Notification | null> => {
    try {
        const notification = await insertNotification(
            opts.userId,
            opts.type,
            opts.title,
            opts.body ?? null,
            opts.data ?? null,
        );
        return notification;
    } catch (error) {
        console.error('[notificationService] dispatch failed:', error);
        return null;
    }
};

export const dispatchManyNotifications = async (
    items: DispatchOptions[],
): Promise<void> => {
    await Promise.allSettled(items.map((it) => dispatchNotification(it)));
};
