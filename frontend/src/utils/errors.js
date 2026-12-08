/**
 * Turn any thrown value (Axios error, string, Error, malformed payload) into a
 * safe, human-readable message. This prevents raw objects from being rendered
 * into React (which would itself throw).
 */
export const getApiErrorMessage = (
  error,
  fallback = 'Something went wrong. Please try again.'
) => {
  if (typeof error === 'string' && error.trim()) return error;
  if (!error || typeof error !== 'object') return fallback;

  const data = error.response?.data;

  if (typeof data === 'string' && data.trim()) return data.trim();

  if (data && typeof data === 'object') {
    if (typeof data.message === 'string' && data.message.trim()) {
      return data.message.trim();
    }
    if (typeof data.error === 'string' && data.error.trim()) {
      return data.error.trim();
    }
  }

  if (error.code === 'ECONNABORTED' || error.code === 'ETIMEDOUT') {
    return 'The request timed out. Please check your connection and try again.';
  }

  if (error.message === 'Network Error') {
    return 'Unable to reach the server. Please check your connection and try again.';
  }

  if (typeof error.message === 'string' && error.message.trim()) {
    return error.message.trim();
  }

  return fallback;
};

export const isUnauthorizedError = (error) =>
  error?.response?.status === 401;

export const isConflictError = (error) =>
  error?.response?.status === 409;

export const isNotFoundError = (error) =>
  error?.response?.status === 404;

/**
 * Coerce an API payload into a safe array without throwing on null/objects.
 */
export const toSafeArray = (value) => (Array.isArray(value) ? value : []);

/**
 * Coerce a value to a trimmed string.
 */
export const toSafeString = (value) =>
  typeof value === 'string' ? value : value == null ? '' : String(value);
