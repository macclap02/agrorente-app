import { useState, useEffect, useCallback } from 'react';
import { notificationService, Notification } from '../services/notificationService';
import { useAuth } from '../context/AuthContext';
import { isPocketBaseConfigured } from '../lib/pocketbase';

const isRealUser = (userId: string) =>
  isPocketBaseConfigured &&
  !userId.startsWith('TEMP-') &&
  !userId.startsWith('POC-') &&
  !userId.startsWith('GUEST-');

export const useNotifications = () => {
  const { user } = useAuth();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  const fetchNotifications = useCallback(async () => {
    if (!user || !isRealUser(user.id)) {
      setNotifications([]);
      setUnreadCount(0);
      setLoading(false);
      return;
    }
    try {
      setLoading(true);
      const data = await notificationService.getNotifications(user.id);
      setNotifications(data);
      setUnreadCount(data.filter((n) => !n.is_read).length);
    } catch {
      setNotifications([]);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    fetchNotifications();

    let unsubscribe: (() => void) | undefined;

    if (user && isRealUser(user.id)) {
      notificationService
        .subscribeToNotifications(user.id, (newNotif) => {
          setNotifications((prev) => [newNotif, ...prev]);
          setUnreadCount((prev) => prev + 1);
        })
        .then((unsub) => {
          unsubscribe = unsub;
        })
        .catch(() => {});
    }

    return () => {
      if (unsubscribe) unsubscribe();
    };
  }, [user, fetchNotifications]);

  const markAsRead = async (id: string) => {
    if (!isPocketBaseConfigured) return;
    try {
      await notificationService.markAsRead(id);
      setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, is_read: true } : n)));
      setUnreadCount((prev) => Math.max(0, prev - 1));
    } catch {
      // Ignore offline error
    }
  };

  const markAllAsRead = async () => {
    if (!user || !isRealUser(user.id)) return;
    try {
      await notificationService.markAllAsRead(user.id);
      setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
      setUnreadCount(0);
    } catch {
      // Ignore offline error
    }
  };

  return {
    notifications,
    loading,
    unreadCount,
    markAsRead,
    markAllAsRead,
    refresh: fetchNotifications,
  };
};
