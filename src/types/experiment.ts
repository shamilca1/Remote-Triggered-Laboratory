export type MachineType =
  | "DC machine"
  | "Induction machine"
  | "Transformer";

export type Difficulty = "Beginner" | "Intermediate" | "Advanced";

/** One quantity the laboratory setup measures and streams back. */
export interface MeasurandSpec {
  key: string;
  label: string;
  unit: string;
  precision: number;
  min: number;
  max: number;
}

/** One graph the experiment expects, plotted from recorded readings. */
export interface ChartSpec {
  id: string;
  title: string;
  xKey: string;
  xLabel: string;
  yKey: string;
  yLabel: string;
}

/** One switch on the remote control panel. */
export interface ControlSpec {
  id: string;
  label: string;
  description: string;
  /** Control id that must be ON before this one can be switched on. */
  interlock?: string;
}

/** Mock-only hints for the telemetry simulator. Removed once real hardware streams data. */
export interface SimulationHints {
  loadSpeedFactor?: number;
  loadCurrentFactor?: number;
}

export interface Experiment {
  id: string;
  code: string;
  name: string;
  summary: string;
  description: string;
  machineType: MachineType;
  difficulty: Difficulty;
  durationMinutes: number;
  objectives: string[];
  theory: string[];
  equipment: string[];
  procedure: string[];
  safety: string[];
  diagramUrl: string;
  measurands: MeasurandSpec[];
  controls: ControlSpec[];
  charts: ChartSpec[];
  simulation?: SimulationHints;
}
