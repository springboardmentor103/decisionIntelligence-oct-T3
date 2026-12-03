const alertStyles = {
  error: 'border-red-800/50 bg-red-950/40 text-red-300',
  success: 'border-emerald-800/50 bg-emerald-950/40 text-emerald-300',
  warning: 'border-amber-800/50 bg-amber-950/30 text-amber-300',
  info: 'border-sky-800/50 bg-sky-950/30 text-sky-300',
};

export const FieldError = ({ id, message }) => {
  if (!message) return null;
  return (
    <p id={id} role="alert" className="mt-1 text-xs font-medium text-red-400">
      {message}
    </p>
  );
};

export const FormAlert = ({ type = 'error', message, onDismiss }) => {
  if (!message || typeof message !== 'string') return null;

  return (
    <div
      role={type === 'error' ? 'alert' : 'status'}
      className={`mb-4 flex items-start justify-between gap-3 rounded-lg border px-3 py-2.5 text-sm ${
        alertStyles[type] || alertStyles.error
      }`}
    >
      <span className="min-w-0 break-words">{message}</span>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss message"
          className="shrink-0 text-current opacity-70 transition hover:opacity-100"
        >
          ✕
        </button>
      )}
    </div>
  );
};
