export const STORAGE_KEYS = {
  PRODUCTS: 'products',
  FAVORITES: 'favorites',
  MEETINGS: 'meetings',
  INQUIRIES: 'inquiries',
  ADMIN_PREFERENCES: 'adminPreferences',
  SITE_SETTINGS: 'siteSettings',
};

/**
 * Safely reads and parses JSON from browser LocalStorage.
 */
export function loadFromStorage(key, fallback) {
  try {
    const raw = window.localStorage.getItem(key);
    if (raw === null) return fallback;
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

/**
 * Safely serializes and saves a value to browser LocalStorage.
 * Returns { ok: boolean, error?: string }.
 */
export function saveToStorage(key, value) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error:
        err?.name === 'QuotaExceededError'
          ? 'Browser LocalStorage is full (~5MB limit). Remove old media or use smaller/compressed files.'
          : 'Unable to save to LocalStorage.',
    };
  }
}

/**
 * Loads LocalStorage data and refreshes defaults whenever the schema version bumps.
 */
export function loadVersionedStorage(key, versionKey, version, fallback) {
  try {
    const storedVersion = window.localStorage.getItem(versionKey);
    if (storedVersion !== version) {
      saveToStorage(key, fallback);
      window.localStorage.setItem(versionKey, version);
      return fallback;
    }
    const existing = loadFromStorage(key, null);
    if (existing === null) {
      saveToStorage(key, fallback);
      return fallback;
    }
    return existing;
  } catch {
    return fallback;
  }
}

/**
 * Estimates total LocalStorage space currently used by this site (in KB).
 */
export function getLocalStorageUsageKB() {
  try {
    let totalChars = 0;
    for (let i = 0; i < window.localStorage.length; i += 1) {
      const k = window.localStorage.key(i);
      const v = k ? window.localStorage.getItem(k) || '' : '';
      totalChars += (k?.length || 0) + v.length;
    }
    return Math.round((totalChars * 2) / 1024);
  } catch {
    return 0;
  }
}
