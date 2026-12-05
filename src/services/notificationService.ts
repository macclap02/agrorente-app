import { pb } from '../lib/pocketbase';

export interface Notification {
    id: string;
    user_id: string;
    title: string;
    message: string;
    type: 'info' | 'success' | 'warning' | 'error';
    is_read: boolean;
    link?: string;
    created_at: string;
}

export const notificationService = {
    async getNotifications(userId: string) {
        try {
            const records = await pb.collection('notifications').getList(1, 50, {
                filter: `user_id = "${userId}"`,
                sort: '-created_at',
            });
            return records.items.map(record => ({
                id: record.id,
                user_id: record.user_id,
                title: record.title,
                message: record.message,
                type: record.type,
                is_read: record.is_read,
                link: record.link,
                created_at: record.created
            })) as unknown as Notification[];
        } catch (error) {
            console.error('Error fetching notifications:', error);
            throw error;
        }
    },

    async markAsRead(notificationId: string) {
        try {
            await pb.collection('notifications').update(notificationId, { is_read: true });
        } catch (error) {
            console.error('Error marking notification as read:', error);
            throw error;
        }
    },

    async markAllAsRead(userId: string) {
        try {
            const records = await pb.collection('notifications').getFullList({
                filter: `user_id = "${userId}" && is_read = false`,
            });
            for (const record of records) {
                await pb.collection('notifications').update(record.id, { is_read: true });
            }
        } catch (error) {
            console.error('Error marking all notifications as read:', error);
            throw error;
        }
    },

    async subscribeToNotifications(userId: string, callback: (notification: Notification) => void) {
        return pb.collection('notifications').subscribe('*', (e) => {
            if (e.action === 'create' && e.record.user_id === userId) {
                callback({
                    id: e.record.id,
                    user_id: e.record.user_id,
                    title: e.record.title,
                    message: e.record.message,
                    type: e.record.type,
                    is_read: e.record.is_read,
                    link: e.record.link,
                    created_at: e.record.created
                } as unknown as Notification);
            }
        });
    }
};
