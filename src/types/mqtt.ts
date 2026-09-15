import type { LaboratoryStatus } from "./laboratory";

/**
 * Placeholder wire protocol. The real MQTT payloads are still under research;
 * everything below is an initial abstraction and is expected to change.
 * Nothing outside services/ and server/ may depend on the payload shape.
 */
export interface ExperimentCommand {
  sessionId: string;
  laboratoryId: string;
  command: "CONNECT" | "CONFIGURE" | "SET_SWITCH" | "STOP" | (string & {});
  parameters?: Record<string, unknown>;
  issuedAt: string;
}

export interface ExperimentTelemetry {
  sessionId: string;
  laboratoryId: string;
  timestamp: number;
  values: Record<string, number>;
}

export type TelemetryQuality = "LIVE" | "STALE" | "DISCONNECTED";

/**
 * The seam where a real broker client (or a WebSocket/SSE bridge to a
 * server-side client) replaces the mock implementation.
 */
export interface MqttClientLike {
  publishCommand(command: ExperimentCommand): Promise<void>;
  subscribeToTelemetry(
    sessionId: string,
    callback: (telemetry: ExperimentTelemetry) => void
  ): () => void;
  subscribeToStatus(
    laboratoryId: string,
    callback: (status: LaboratoryStatus) => void
  ): () => void;
}
