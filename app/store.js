// Saving and loading. Everything stays in this browser's localStorage; nothing is sent anywhere.
// Storage is injectable so tests can use a plain object instead of localStorage.
import { DATA_VERSION, addLog, emptyState, isBlankState, mergeStates, normalizeState } from './model.js';

export const STORAGE_KEY = 'covenara:v1';
/** Saved data that could not be read in full is copied here before anything is saved over it. */
export const UNREADABLE_KEY = 'covenara:v1:unreadable';
/** Where the app saved its data while it was called Trustboard (before 2.0.0). */
export const OLD_STORAGE_KEY = 'trustboard:v1';
export const OLD_UNREADABLE_KEY = 'trustboard:v1:unreadable';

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

/** Reads saved text: { state, whole }, where `whole` is false if anything in it was lost, or null if it is no board. */
function parseSaved(text, builtInIds) {
  let data = null;
  try {
    data = JSON.parse(text);
  } catch {
    return null;
  }
  if (!data || typeof data !== 'object' || Array.isArray(data)) return null;
  const { state, errors } = normalizeState(migrate(data), builtInIds);
  return { state, whole: !errors.length && !(Number(data.version) > DATA_VERSION) };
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
    const saved = parseSaved(raw, builtInIds);
    if (!saved?.whole) keepUnreadable(raw);
    if (!saved) return { ...emptyState(), unreadable: true };
    if (!saved.whole) saved.state.unreadable = true;
    return saved.state;
  }

  /**
   * Moves a board saved under the app's previous name into `mine` and saves it.
   * The old entry is removed only after the new one is safely written; if that fails, it stays and is tried again
   * at the next start. Returns null when there is nothing to move, otherwise { state, moved, joined, saved }.
   */
  function bringOver(mine) {
    const get = (key) => {
      try {
        return storage?.getItem(key) ?? null;
      } catch {
        return null;
      }
    };
    const drop = (key) => {
      try {
        storage.removeItem(key);
      } catch {
        /* it stays, and is joined again next time */
      }
    };
    // There is room for one unreadable copy. While it is taken, anything else that needs it waits where it is.
    const rescue = (key, text) => {
      if (unreadableCopy() !== null) return false;
      keepUnreadable(text);
      if (pending === null) drop(key);
      return true;
    };

    let result = null;
    const text = get(OLD_STORAGE_KEY);
    const old = text ? parseSaved(text, builtInIds) : null;
    if (text && !old) {
      if (rescue(OLD_STORAGE_KEY, text)) result = { state: { ...mine, unreadable: true }, moved: false, joined: false, saved: true };
    } else if (old) {
      const { state, errors } = mergeStates(mine, old.state, builtInIds);
      const whole = old.whole && !errors.length;
      if (whole || unreadableCopy() === null) {
        if (!whole) keepUnreadable(text);
        const moved = state !== mine && !isBlankState(old.state);
        if (moved) addLog(state, 'Brought over your board from Trustboard');
        if (!whole || mine.unreadable) state.unreadable = true;
        result = { state, moved, joined: moved && !mine.meta?.demo && !isBlankState(mine), saved: false };
        try {
          write(state);
          result.saved = true;
          drop(OLD_STORAGE_KEY);
        } catch {
          /* no room, or blocked: the old entry stays */
        }
      }
    }
    const oldUnreadable = get(OLD_UNREADABLE_KEY);
    if (oldUnreadable && rescue(OLD_UNREADABLE_KEY, oldUnreadable)) {
      result = { moved: false, joined: false, saved: true, ...result, state: { ...(result?.state ?? mine), unreadable: true } };
    }
    return result;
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

  return { read, write, bringOver, canSave: () => pending === null, unreadableCopy, release, discardUnreadable };
}
