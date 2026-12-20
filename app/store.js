// Saving and loading. Everything stays in this browser's localStorage; nothing is sent anywhere.
// Storage is injectable so tests can use a plain object instead of localStorage.
import { DATA_VERSION, emptyState, normalizeState } from './model.js';

export const STORAGE_KEY = 'trustboard:v1';
/** Saved data that could not be read in full is copied here before anything is saved over it. */
export const UNREADABLE_KEY = 'trustboard:v1:unreadable';

/** Older data shapes are upgraded here, one version at a time (none yet). */
const MIGRATIONS = {};

export function migrate(data) {
  let current = data;
  let version = Number(current?.version ?? 0);
  while (version < DATA_VERSION && MIGRATIONS[version]) {
    current = MIGRATIONS[version](current);
    version = Number(current.version);
  }
  return current;
}

/**
 * Wraps a Storage-like object ({ getItem, setItem, removeItem }).
 * read() keeps a copy of saved data it cannot read in full (bad JSON, the wrong shape, entries it had to drop,
 * or a newer version) under UNREADABLE_KEY and marks the result `unreadable`, so the next save loses nothing.
 * If there is no room for the copy, it is held in memory and write() refuses to save until release().
 */
export function createStore(storage = globalThis.localStorage, builtInIds = []) {
  let pending = null;

  function keepUnreadable(text) {
    try {
      if (storage.getItem(UNREADABLE_KEY) !== text) storage.setItem(UNREADABLE_KEY, text);
      pending = null;
    } catch {
      pending = text;
    }
  }

  function read() {
    let raw = null;
    try {
      raw = storage?.getItem(STORAGE_KEY) ?? null;
    } catch {
      return emptyState();
    }
    if (!raw) return emptyState();
    let data = null;
    try {
      data = JSON.parse(raw);
    } catch {
      data = null;
    }
    if (!data || typeof data !== 'object' || Array.isArray(data)) {
      keepUnreadable(raw);
      return { ...emptyState(), unreadable: true };
    }
    const { state, errors } = normalizeState(migrate(data), builtInIds);
    if (errors.length || Number(data.version) > DATA_VERSION) {
      keepUnreadable(raw);
      state.unreadable = true;
    }
    return state;
  }

  function write(state) {
    if (pending !== null) throw new Error('Unreadable saved data has not been kept yet');
    const { unreadable, ...rest } = state;
    storage?.setItem(STORAGE_KEY, JSON.stringify({ ...rest, version: DATA_VERSION }));
  }

  function unreadableCopy() {
    try {
      return storage?.getItem(UNREADABLE_KEY) ?? pending;
    } catch {
      return pending;
    }
  }

  /** Saving is allowed again once the user has the copy (for example, downloaded). */
  function release() {
    pending = null;
  }

  function discardUnreadable() {
    pending = null;
    try {
      storage?.removeItem?.(UNREADABLE_KEY);
    } catch {
      /* nothing to remove */
    }
  }

  return { read, write, canSave: () => pending === null, unreadableCopy, release, discardUnreadable };
}
