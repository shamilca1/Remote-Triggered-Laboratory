import { seedHistory } from "@/data/history";
import { computeResults } from "@/lib/results";
import { readJson, removeKey, STORAGE_KEYS, writeJson } from "@/lib/storage";
import type {
  Experiment,
  ExperimentReading,
  ExperimentSession,
} from "@/types";
import { apiGet, apiPost } from "./api";

/**
 * Session lifecycle. The server owns reservation and release; the browser
 * keeps a mirror of the active session (switches, readings, setup progress)
 * so a refresh mid-experiment recovers cleanly even if the mock in-memory
 * backend restarted. With a real database the mirror becomes a cache only.
 */
export interface ActiveSessionState {
  session: ExperimentSession;
  switches: Record<string, boolean>;
  readings: ExperimentReading[];
  setupDone: boolean;
}

export async function startExperimentSession(
  experimentId: string,
  laboratoryId: string
): Promise<ExperimentSession> {
  const data = await apiPost<{ session: ExperimentSession }>("/api/sessions", {
    experimentId,
    laboratoryId,
  });
  const state: ActiveSessionState = {
    session: data.session,
    switches: {},
    readings: [],
    setupDone: false,
  };
  writeJson(STORAGE_KEYS.activeSession, state);
  return data.session;
}

export function loadActiveState(sessionId?: string): ActiveSessionState | null {
  const state = readJson<ActiveSessionState>(STORAGE_KEYS.activeSession);
  if (!state) return null;
  if (sessionId && state.session.id !== sessionId) return null;
  return state;
}

export function persistActiveState(state: ActiveSessionState): void {
  writeJson(STORAGE_KEYS.activeSession, state);
}

export async function getSession(sessionId: string): Promise<ExperimentSession | null> {
  try {
    const data = await apiGet<{ session: ExperimentSession }>(
      `/api/sessions/${encodeURIComponent(sessionId)}`
    );
    return data.session;
  } catch {
    const active = loadActiveState(sessionId);
    if (active) return active.session;
    const history = listLocalHistory().find((s) => s.id === sessionId);
    return history ?? null;
  }
}

export async function stopExperiment(
  session: ExperimentSession,
  experiment: Experiment,
  readings: ExperimentReading[],
  options: { cancelled?: boolean } = {}
): Promise<ExperimentSession> {
  const results = options.cancelled ? undefined : computeResults(experiment, readings);
  let ended: ExperimentSession = {
    ...session,
    readings,
    results,
    status: options.cancelled ? "CANCELLED" : "COMPLETED",
    endedAt: new Date().toISOString(),
  };
  try {
    const data = await apiPost<{ session: ExperimentSession | null }>(
      `/api/sessions/${encodeURIComponent(session.id)}/end`,
      { readings, results, cancelled: options.cancelled ?? false }
    );
    if (data.session) ended = data.session;
  } catch {
    // Server unreachable — keep the locally built record so nothing is lost.
  }
  appendLocalHistory(ended);
  removeKey(STORAGE_KEYS.activeSession);
  return ended;
}

function listLocalHistory(): ExperimentSession[] {
  return readJson<ExperimentSession[]>(STORAGE_KEYS.history) ?? [];
}

function appendLocalHistory(session: ExperimentSession): void {
  const rest = listLocalHistory().filter((s) => s.id !== session.id);
  writeJson(STORAGE_KEYS.history, [session, ...rest]);
}

/** Seeded demo history + everything completed in this browser. */
export async function listHistory(studentId: string): Promise<ExperimentSession[]> {
  const local = listLocalHistory().filter((s) => s.studentId === studentId);
  const localIds = new Set(local.map((s) => s.id));
  const seeded = seedHistory.filter(
    (s) => s.studentId === studentId && !localIds.has(s.id)
  );
  return [...local, ...seeded].sort(
    (a, b) => new Date(b.startedAt).getTime() - new Date(a.startedAt).getTime()
  );
}

export async function getHistorySession(
  studentId: string,
  sessionId: string
): Promise<ExperimentSession | null> {
  const history = await listHistory(studentId);
  return history.find((s) => s.id === sessionId) ?? null;
}
