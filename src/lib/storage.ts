/**
 * Thin, fail-safe wrapper around localStorage. Only prototype state lives
 * here (active session mirror, completed history). A real deployment moves
 * all of it behind the API and a database.
 */
export const STORAGE_KEYS = {
  activeSession: "rtl.active-session",
  history: "rtl.session-history",
} as const;

export function readJson<T>(key: string): T | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

export function writeJson(key: string, value: unknown): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage full or unavailable — prototype state is disposable.
  }
}

export function removeKey(key: string): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(key);
  } catch {
    // ignore
  }
}
