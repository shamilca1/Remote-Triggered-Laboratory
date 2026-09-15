export type SessionStatus =
  | "INITIALIZING"
  | "CONNECTING"
  | "CONFIGURING"
  | "WAITING_FOR_HARDWARE"
  | "READY"
  | "RUNNING"
  | "COMPLETED"
  | "CANCELLED"
  | "ERROR";

export interface ExperimentReading {
  timestamp: string;
  values: Record<string, number>;
}

export interface ExperimentResultSummary {
  label: string;
  value: string;
}

export interface ExperimentSession {
  id: string;
  studentId: string;
  experimentId: string;
  laboratoryId: string;
  startedAt: string;
  endedAt?: string;
  status: SessionStatus;
  readings: ExperimentReading[];
  results?: ExperimentResultSummary[];
}
