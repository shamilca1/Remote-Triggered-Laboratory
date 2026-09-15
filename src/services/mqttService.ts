import type {
  ExperimentCommand,
  ExperimentSession,
  ExperimentTelemetry,
  LaboratoryStatus,
  MqttClientLike,
} from "@/types";
import { apiPost } from "./api";
import { delay, jitter } from "@/lib/delay";
import {
  ensureDevice,
  setDeviceSwitch,
  stopDevice,
  subscribeDevice,
} from "./mockDevice";

/**
 * ── The hardware seam ─────────────────────────────────────────────────────
 * Everything the UI knows about the laboratory hardware goes through
 * `sendExperimentCommand` (downlink) and `mqttClient.subscribeToTelemetry`
 * (uplink). The wire protocol lives only in types/mqtt.ts.
 *
 * Today:  command → POST /api/…/commands (ownership check) → mock device
 *         telemetry ← in-browser simulator
 *
 * Later:  command → POST /api/…/commands → server MQTT client → broker → ESP32
 *         telemetry ← ESP32 → broker → server subscriber → WebSocket/SSE → UI
 *
 * Nothing outside this file (and mockDevice.ts, which it replaces) changes.
 */
class MockMqttClient implements MqttClientLike {
  async publishCommand(command: ExperimentCommand): Promise<void> {
    // Simulated radio/actuation latency.
    await delay(jitter(350, 400));
    switch (command.command) {
      case "CONFIGURE": {
        const experimentId = String(command.parameters?.experimentId ?? "");
        const switches = command.parameters?.switches as
          | Record<string, boolean>
          | undefined;
        ensureDevice(command.sessionId, command.laboratoryId, experimentId, switches);
        break;
      }
      case "SET_SWITCH": {
        // A small chance the acknowledgement never arrives, so the UI's
        // failure path stays honest.
        if (Math.random() < 0.04) {
          throw new Error("The controller did not acknowledge the command. Try again.");
        }
        setDeviceSwitch(
          command.sessionId,
          String(command.parameters?.control ?? ""),
          Boolean(command.parameters?.state)
        );
        break;
      }
      case "STOP":
        stopDevice(command.sessionId);
        break;
      default:
        break;
    }
  }

  subscribeToTelemetry(
    sessionId: string,
    callback: (telemetry: ExperimentTelemetry) => void
  ): () => void {
    return subscribeDevice(sessionId, callback);
  }

  subscribeToStatus(
    _laboratoryId: string,
    _callback: (status: LaboratoryStatus) => void
  ): () => void {
    // Status is polled over the API in the mock build; a live feed plugs in here.
    return () => undefined;
  }
}

export const mqttClient: MqttClientLike = new MockMqttClient();

/**
 * Single entry point for every hardware command. The API call keeps the
 * server in the loop (authentication + session ownership) even in mock mode.
 */
export async function sendExperimentCommand(
  session: ExperimentSession,
  command: ExperimentCommand["command"],
  parameters?: Record<string, unknown>
): Promise<void> {
  await apiPost(`/api/sessions/${encodeURIComponent(session.id)}/commands`, {
    command,
    parameters,
  });
  await mqttClient.publishCommand({
    sessionId: session.id,
    laboratoryId: session.laboratoryId,
    command,
    parameters,
    issuedAt: new Date().toISOString(),
  });
}
