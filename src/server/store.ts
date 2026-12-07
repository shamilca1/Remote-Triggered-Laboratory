import { getExperimentById } from "@/data/experiments";
import { laboratories, seedLaboratoryStatuses } from "@/data/laboratories";
import { getHardwarePresence, hardwareLabId } from "@/services/mqttServer";
import type {
  ExperimentReading,
  ExperimentResultSummary,
  ExperimentSession,
  LaboratoryStatus,
  LaboratoryWithStatus,
} from "@/types";

/**
 * In-memory mock backend. It is the single authority for laboratory
 * availability and session ownership so the frontend can never decide
 * availability on its own. Replace with PostgreSQL/Supabase + an MQTT
 * presence feed; the route handlers stay the same.
 *
 * Kept on globalThis so it survives dev-server hot reloads. State resets
 * when the process restarts — acceptable for the prototype, and the client
 * keeps a localStorage mirror of its own active session as a fallback.
 */
interface MockStore {
  statuses: Map<string, LaboratoryStatus>;
  sessions: Map<string, ExperimentSession>;
  counter: number;
}

const globalRef = globalThis as typeof globalThis & { __rtlStore?: MockStore };

function createStore(): MockStore {
  const statuses = new Map<string, LaboratoryStatus>();
  for (const status of seedLaboratoryStatuses) {
    statuses.set(status.laboratoryId, { ...status });
  }
  return { statuses, sessions: new Map(), counter: 118 };
}

function store(): MockStore {
  if (!globalRef.__rtlStore) globalRef.__rtlStore = createStore();
  return globalRef.__rtlStore;
}

/**
 * Simulated setups use their stored status. The real ESP32 rig is ENGAGED
 * while a session holds it, otherwise AVAILABLE only while the board reports
 * online over MQTT, and OFFLINE whenever it (or the broker) is unreachable.
 */
function statusOf(laboratoryId: string): LaboratoryStatus {
  const stored = store().statuses.get(laboratoryId);
  if (laboratoryId !== hardwareLabId()) {
    return (
      stored ?? {
        laboratoryId,
        availability: "OFFLINE",
        lastSeen: new Date(0).toISOString(),
      }
    );
  }
  if (stored?.availability === "ENGAGED") return stored;
  const presence = getHardwarePresence();
  return {
    laboratoryId,
    availability: presence.online ? "AVAILABLE" : "OFFLINE",
    lastSeen: presence.since ?? new Date(0).toISOString(),
  };
}

export function getLabsWithStatus(experimentId?: string): LaboratoryWithStatus[] {
  return laboratories
    .filter((laboratory) =>
      experimentId ? laboratory.supportedExperiments.includes(experimentId) : true
    )
    .map((laboratory) => ({ laboratory, status: statusOf(laboratory.id) }));
}

export type ReserveResult =
  | { ok: true; session: ExperimentSession }
  | { ok: false; code: 400 | 404 | 409; error: string };

/** Atomic reserve: availability is checked and flipped server-side only. */
export function reserveLaboratory(
  studentId: string,
  experimentId: string,
  laboratoryId: string
): ReserveResult {
  const s = store();
  const laboratory = laboratories.find((l) => l.id === laboratoryId);
  const experiment = getExperimentById(experimentId);
  if (!laboratory || !experiment) {
    return { ok: false, code: 404, error: "Unknown laboratory or experiment." };
  }
  if (!laboratory.supportedExperiments.includes(experimentId)) {
    return { ok: false, code: 400, error: "This setup does not support the selected experiment." };
  }
  const status = statusOf(laboratoryId);
  if (status.availability !== "AVAILABLE") {
    return {
      ok: false,
      code: 409,
      error:
        status.availability === "OFFLINE" && laboratoryId === hardwareLabId()
          ? "The ESP32 is offline. Check that it is powered and connected to the broker."
          : "The laboratory setup is no longer available. Choose another setup.",
    };
  }

  s.counter += 1;
  const session: ExperimentSession = {
    id: `EM-2026-${String(s.counter).padStart(6, "0")}`,
    studentId,
    experimentId,
    laboratoryId,
    startedAt: new Date().toISOString(),
    status: "INITIALIZING",
    readings: [],
  };
  s.sessions.set(session.id, session);
  s.statuses.set(laboratoryId, {
    laboratoryId,
    availability: "ENGAGED",
    currentSessionId: session.id,
    currentExperimentName: experiment.name,
    lastSeen: new Date().toISOString(),
  });
  return { ok: true, session };
}

export function getSession(sessionId: string): ExperimentSession | undefined {
  return store().sessions.get(sessionId);
}

export function markSessionRunning(sessionId: string): void {
  const session = store().sessions.get(sessionId);
  if (session && (session.status === "INITIALIZING" || session.status === "READY")) {
    session.status = "RUNNING";
  }
}

export function endSession(
  sessionId: string,
  payload: {
    readings: ExperimentReading[];
    results?: ExperimentResultSummary[];
    cancelled?: boolean;
  }
): ExperimentSession | undefined {
  const s = store();
  const session = s.sessions.get(sessionId);
  if (!session) return undefined;
  session.readings = payload.readings;
  session.results = payload.results;
  session.status = payload.cancelled ? "CANCELLED" : "COMPLETED";
  session.endedAt = new Date().toISOString();

  const status = s.statuses.get(session.laboratoryId);
  if (status && status.currentSessionId === sessionId) {
    s.statuses.set(session.laboratoryId, {
      laboratoryId: session.laboratoryId,
      availability: "AVAILABLE",
      lastSeen: new Date().toISOString(),
    });
  }
  return session;
}
