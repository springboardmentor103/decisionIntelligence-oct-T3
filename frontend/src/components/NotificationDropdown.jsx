const NotificationDropdown = ({
  notifications = [],
  loading = false,
  error = '',
  onMarkAsRead = () => {},
  onMarkAllAsRead = () => {},
  markingNotification = {},
  onRetry,
}) => {
  const items = Array.isArray(notifications)
    ? notifications.filter((item) => item && typeof item === 'object')
    : [];
  const unreadCount = items.filter((item) => !item.read).length;

  return (
    <div className="absolute right-0 top-full z-[100] mt-3 w-[min(360px,calc(100vw-24px))] overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-2xl dark:border-gray-700 dark:bg-[#13171e]">

      {/* Header */}
      <div className="flex items-center justify-between border-b border-gray-200 px-4 py-4 dark:border-gray-800">
        <div>
          <h3 className="font-bold text-gray-900 dark:text-white">
            Notifications
          </h3>
          <p className="mt-1 text-xs text-gray-600 dark:text-gray-400">
            {unreadCount} unread
          </p>
        </div>

        <button
          type="button"
          onClick={onMarkAllAsRead}
          disabled={unreadCount === 0}
          className="text-xs font-semibold text-amber-700 hover:text-amber-800 disabled:cursor-not-allowed disabled:opacity-40 dark:text-amber-400 dark:hover:text-amber-300"
        >
          Mark all as read
        </button>
      </div>

      {/* Notification list */}
      <div className="max-h-[380px] overflow-y-auto">
        {loading ? (
          <p className="p-6 text-center text-sm text-gray-600 dark:text-gray-400">
            Loading notifications...
          </p>
        ) : error ? (
          <div role="alert" className="space-y-3 p-6 text-center">
            <p className="text-sm text-red-600 dark:text-red-400">{error}</p>
            {onRetry && (
              <button
                type="button"
                onClick={onRetry}
                className="rounded-lg bg-gray-100 px-3 py-1.5 text-xs font-bold text-amber-700 transition hover:bg-gray-200 dark:bg-gray-800 dark:text-amber-400 dark:hover:bg-gray-700"
              >
                Retry
              </button>
            )}
          </div>
        ) : items.length === 0 ? (
          <p className="p-6 text-center text-sm text-gray-600 dark:text-gray-400">
            You're all caught up!
          </p>
        ) : (
          items.map((item) => (
            <div
              key={item.id}
              className={`border-b border-gray-200 px-4 py-4 transition hover:bg-gray-100 dark:border-gray-800/70 dark:hover:bg-gray-800/40 ${
                !item.read ? 'bg-amber-50 dark:bg-amber-400/5' : ''
              }`}
            >
              <div className="flex items-start gap-3">

                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gray-100 text-lg dark:bg-gray-800">
                  {item.icon || '🔔'}
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-semibold text-gray-900 dark:text-white">
                      {item.title || 'New activity'}
                    </p>

                    {!item.read && (
                      <span className="h-2 w-2 shrink-0 rounded-full bg-amber-400" />
                    )}
                  </div>

                  <p className="mt-1 text-xs leading-relaxed text-gray-600 dark:text-gray-400">
                    {item.desc || ''}
                  </p>

                  <div className="mt-2 flex items-center justify-between gap-2">
                    <span className="text-[10px] text-gray-500 dark:text-gray-500">
                      {item.time}
                    </span>

                    {!item.read && (
                      <button
                        type="button"
                        onClick={() => onMarkAsRead(item.id)}
                        disabled={Boolean(markingNotification?.[item.id])}
                        className="text-xs font-semibold text-amber-700 hover:text-amber-800 disabled:opacity-50 dark:text-amber-400 dark:hover:text-amber-300"
                      >
                        {markingNotification?.[item.id]
                          ? 'Saving...'
                          : 'Mark as read'}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Footer */}
      <div className="border-t border-gray-200 px-4 py-3 text-center dark:border-gray-800">
        <span className="text-xs text-gray-600 dark:text-gray-500">
          DecisionHub Activity
        </span>
      </div>
    </div>
  );
};

export default NotificationDropdown;
