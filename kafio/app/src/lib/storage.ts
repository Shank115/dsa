// Native: key-value storage backed by SQLite (also used by Supabase auth).
import 'expo-sqlite/localStorage/install';

export function loadJSON<T>(key: string, fallback: T): T {
  try {
    const raw = globalThis.localStorage?.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export function saveJSON(key: string, value: unknown) {
  try {
    globalThis.localStorage?.setItem(key, JSON.stringify(value));
  } catch {
    // storage unavailable — keep running with in-memory state
  }
}

export function removeKey(key: string) {
  try {
    globalThis.localStorage?.removeItem(key);
  } catch {}
}
