
import { useCallback, useEffect, useState } from 'react';
import {
  fetchNotifications,
  markNotificationAsRead,
  markAllNotificationsAsRead,
} from '../services/api';
import NotificationDropdown from './NotificationDropdown';

const fetchFormattedNotifications = async () => {
  const response = await fetchNotifications();

  return (response.data || []).map((item) => ({
    id: item.id,
    type: item.type || 'ACTIVITY',
    title: item.title || 'New activity',
    desc: item.message || '',
    time: item.createdAt
      ? new Date(item.createdAt).toLocaleString()
      : '',
    icon:
      item.type === 'COMMENT' ? '💬'
        : item.type === 'REPLY' ? '↩️'
          : item.type === 'DEADLINE' ? '⏰'
            : item.type === 'VOTE_MILESTONE' ? '📊'
              : '🔔',
    read: item.read,
  }));
};

const notificationErrorMessage = (err) =>
  err.response?.data?.message || 'Unable to load notifications.';

const NotificationBell = () => {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const [markingNotification, setMarkingNotification] = useState({});

  const refreshNotifications = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      setNotifications(await fetchFormattedNotifications());
    } catch (err) {
      setError(notificationErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchFormattedNotifications()
      .then((items) => {
        setNotifications(items);
        setError('');
        setLoading(false);
      })
      .catch((err) => {
        setError(notificationErrorMessage(err));
        setLoading(false);
      });
  }, []);

  const unreadCount = notifications.filter(
    (item) => !item.read
  ).length;

  const handleToggle = () => {
    const nextOpen = !isOpen;
    setIsOpen(nextOpen);

    if (nextOpen) {
      refreshNotifications();
    }
  };

  const handleMarkAsRead = async (notificationId) => {
    if (markingNotification[notificationId]) return;

    setMarkingNotification((current) => ({
      ...current,
      [notificationId]: true,
    }));

    try {
      await markNotificationAsRead(notificationId);

      setNotifications((current) =>
        current.map((item) =>
          item.id === notificationId
            ? { ...item, read: true }
            : item
        )
      );
    } catch (err) {
      setError(
        err.response?.data?.message ||
        'Unable to mark notification as read.'
      );
    } finally {
      setMarkingNotification((current) => ({
        ...current,
        [notificationId]: false,
      }));
    }
  };

  const handleMarkAllAsRead = async () => {
    if (unreadCount === 0) return;

    try {
      await markAllNotificationsAsRead();

      setNotifications((current) =>
        current.map((item) => ({
          ...item,
          read: true,
        }))
      );

      setError('');
    } catch (err) {
      setError(
        err.response?.data?.message ||
        'Unable to mark notifications as read.'
      );
    }
  };

  return (
    <div className="relative">
      <button
        type="button"
        onClick={handleToggle}
        aria-label={`Notifications, ${unreadCount} unread`}
        aria-expanded={isOpen}
        className="relative flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg text-gray-300 transition hover:bg-gray-800/70 hover:text-amber-400"
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          className="h-6 w-6"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9"
          />
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M10 21h4"
          />
        </svg>

        {unreadCount > 0 && (
          <span className="absolute right-0 top-0 flex h-5 min-w-5 items-center justify-center rounded-full bg-amber-400 px-1 text-[10px] font-bold text-black">
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <NotificationDropdown
          notifications={notifications}
          loading={loading}
          error={error}
          onMarkAsRead={handleMarkAsRead}
          onMarkAllAsRead={handleMarkAllAsRead}
          markingNotification={markingNotification}
        />
      )}
    </div>
  );
};

export default NotificationBell;
