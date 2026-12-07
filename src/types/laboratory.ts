export type LaboratoryAvailability =
  | "AVAILABLE"
  | "ENGAGED"
  | "MAINTENANCE"
  | "OFFLINE";

export interface Laboratory {
  id: string;
  name: string;
  labNumber: string;
  location: string;
  setupName: string;
  controllerId: string;
  supportedExperiments: string[];
  /**
   * True for a setup wired to a real controller over MQTT. Its availability
   * comes from the controller's online/offline presence, not seed data.
   */
  liveHardware?: boolean;
}

export interface LaboratoryStatus {
  laboratoryId: string;
  availability: LaboratoryAvailability;
  currentSessionId?: string;
  currentExperimentName?: string;
  lastSeen: string;
}

export interface LaboratoryWithStatus {
  laboratory: Laboratory;
  status: LaboratoryStatus;
}
