import { useCallback, useEffect, useRef, useState } from 'react';
import {
  fetchNotifications,
  markNotificationAsRead,
  markAllNotificationsAsRead,
} from '../services/api';
import NotificationDropdown from './NotificationDropdown';
import { getApiErrorMessage, toSafeArray } from '../utils/errors';

const formatNotificationTime = (value) => {
  if (!value) return '';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '' : date.toLocaleString();
};

const toNotificationIcon = (type) => {
  switch (type) {
    case 'COMMENT':
      return '💬';
    case 'REPLY':
      return '↩️';
    case 'DEADLINE':
      return '⏰';
    case 'VOTE_MILESTONE':
      return '📊';
    default:
      return '🔔';
  }
};

const fetchFormattedNotifications = async () => {
  const response = await fetchNotifications();

  return toSafeArray(response?.data)
    .filter((item) => item && typeof item === 'object')
    .map((item) => ({
      id: item.id,
      type: item.type || 'ACTIVITY',
      title: item.title || 'New activity',
      desc: item.message || '',
      time: formatNotificationTime(item.createdAt),
      icon: toNotificationIcon(item.type),
      read: Boolean(item.read),
    }));
};

const NotificationBell = () => {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const [markingNotification, setMarkingNotification] = useState({});

  const mountedRef = useRef(true);
  const refreshInFlightRef = useRef(false);
  const markAllInFlightRef = useRef(false);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const refreshNotifications = useCallback(async () => {
    if (refreshInFlightRef.current) return;
    refreshInFlightRef.current = true;

    setLoading(true);
    setError('');

    try {
      const items = await fetchFormattedNotifications();
      if (mountedRef.current) setNotifications(items);
    } catch (err) {
      if (mountedRef.current) {
        setError(getApiErrorMessage(err, 'Unable to load notifications.'));
      }
    } finally {
      refreshInFlightRef.current = false;
      if (mountedRef.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    const run = async () => {
      await refreshNotifications();
    };
    run();
  }, [refreshNotifications]);

  const unreadCount = notifications.filter((item) => !item.read).length;

  const handleToggle = () => {
    const nextOpen = !isOpen;
    setIsOpen(nextOpen);

    if (nextOpen) refreshNotifications();
  };

  const handleMarkAsRead = async (notificationId) => {
    if (markingNotification[notificationId]) return;

    setMarkingNotification((current) => ({
      ...current,
      [notificationId]: true,
    }));

    try {
      await markNotificationAsRead(notificationId);

      if (mountedRef.current) {
        setNotifications((current) =>
          current.map((item) =>
            item.id === notificationId ? { ...item, read: true } : item
          )
        );
        setError('');
      }
    } catch (err) {
      if (mountedRef.current) {
        setError(
          getApiErrorMessage(err, 'Unable to mark notification as read.')
        );
      }
    } finally {
      if (mountedRef.current) {
        setMarkingNotification((current) => ({
          ...current,
          [notificationId]: false,
        }));
      }
    }
  };

  const handleMarkAllAsRead = async () => {
    if (unreadCount === 0 || markAllInFlightRef.current) return;

    markAllInFlightRef.current = true;

    try {
      await markAllNotificationsAsRead();

      if (mountedRef.current) {
        setNotifications((current) =>
          current.map((item) => ({ ...item, read: true }))
        );
        setError('');
      }
    } catch (err) {
      if (mountedRef.current) {
        setError(
          getApiErrorMessage(err, 'Unable to mark notifications as read.')
        );
      }
    } finally {
      markAllInFlightRef.current = false;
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
          onRetry={refreshNotifications}
        />
      )}
    </div>
  );
};

export default NotificationBell;
