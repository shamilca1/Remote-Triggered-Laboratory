import type { LaboratoryWithStatus } from "@/types";
import { apiGet } from "./api";

/**
 * Availability always comes from the server — the client never decides it.
 * Later, subscribe here to live status pushed from MQTT via WebSocket/SSE.
 */
export async function getLaboratoriesForExperiment(
  experimentId: string
): Promise<LaboratoryWithStatus[]> {
  const data = await apiGet<{ laboratories: LaboratoryWithStatus[] }>(
    `/api/laboratories?experimentId=${encodeURIComponent(experimentId)}`
  );
  return data.laboratories;
}

export async function getLaboratoryStatus(): Promise<LaboratoryWithStatus[]> {
  const data = await apiGet<{ laboratories: LaboratoryWithStatus[] }>("/api/laboratories");
  return data.laboratories;
}
