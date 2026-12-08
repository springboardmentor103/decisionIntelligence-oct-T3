/**
 * Small, defensive wrappers around Web Storage.
 *
 * localStorage can throw (private mode, quota, disabled storage) and the
 * values stored by older builds can be malformed. Every read in the app goes
 * through these helpers so a bad value can never crash a render.
 */

export const safeGetItem = (key, fallback = null) => {
  try {
    const value = window.localStorage.getItem(key);
    return value == null ? fallback : value;
  } catch {
    return fallback;
  }
};

export const safeSetItem = (key, value) => {
  try {
    window.localStorage.setItem(key, value);
    return true;
  } catch {
    return false;
  }
};

export const safeRemoveItem = (key) => {
  try {
    window.localStorage.removeItem(key);
  } catch {
    // Storage is unavailable; nothing else can be done safely.
  }
};

export const safeParseJSON = (raw, fallback = null) => {
  if (raw == null || raw === '') return fallback;
  if (typeof raw === 'object') return raw;

  try {
    const parsed = JSON.parse(raw);
    return parsed == null ? fallback : parsed;
  } catch {
    return fallback;
  }
};

export const getStoredToken = () => {
  const token = safeGetItem('token');
  return typeof token === 'string' && token.trim() ? token.trim() : null;
};

export const hasStoredToken = () => Boolean(getStoredToken());

export const getStoredUser = () => {
  const parsed = safeParseJSON(safeGetItem('user'), {});
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return {};
  }
  return parsed;
};

export const clearAuthStorage = () => {
  safeRemoveItem('token');
  safeRemoveItem('user');
};
