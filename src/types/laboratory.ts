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
