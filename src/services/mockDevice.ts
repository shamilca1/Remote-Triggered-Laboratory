import { getExperimentById } from "@/data/experiments";
import type { Experiment, ExperimentTelemetry, MeasurandSpec } from "@/types";

/**
 * MOCK ONLY. Simulates one laboratory setup per session: it remembers the
 * switch states the "hardware" received, ramps each measurand towards a
 * plausible target and emits telemetry once a second. Deleted entirely when
 * real ESP32 telemetry flows through the broker.
 */
interface MockDevice {
  sessionId: string;
  laboratoryId: string;
  experiment: Experiment;
  switches: Record<string, boolean>;
  values: Record<string, number>;
  listeners: Set<(telemetry: ExperimentTelemetry) => void>;
  timer?: ReturnType<typeof setInterval>;
}

const devices = new Map<string, MockDevice>();

export function ensureDevice(
  sessionId: string,
  laboratoryId: string,
  experimentId: string,
  initialSwitches?: Record<string, boolean>
): void {
  if (devices.has(sessionId)) {
    if (initialSwitches) {
      const device = devices.get(sessionId)!;
      device.switches = { ...device.switches, ...initialSwitches };
    }
    return;
  }
  const experiment = getExperimentById(experimentId);
  if (!experiment) return;
  const switches: Record<string, boolean> = {};
  for (const control of experiment.controls) {
    switches[control.id] = initialSwitches?.[control.id] ?? false;
  }
  const values: Record<string, number> = {};
  for (const measurand of experiment.measurands) {
    values[measurand.key] = measurand.min;
  }
  devices.set(sessionId, {
    sessionId,
    laboratoryId,
    experiment,
    switches,
    values,
    listeners: new Set(),
  });
}

export function setDeviceSwitch(sessionId: string, controlId: string, state: boolean): void {
  const device = devices.get(sessionId);
  if (device) device.switches[controlId] = state;
}

export function stopDevice(sessionId: string): void {
  const device = devices.get(sessionId);
  if (!device) return;
  if (device.timer) clearInterval(device.timer);
  devices.delete(sessionId);
}

export function subscribeDevice(
  sessionId: string,
  callback: (telemetry: ExperimentTelemetry) => void
): () => void {
  const device = devices.get(sessionId);
  if (!device) return () => undefined;
  device.listeners.add(callback);
  if (!device.timer) {
    device.timer = setInterval(() => tick(device), 1000);
  }
  return () => {
    device.listeners.delete(callback);
    if (device.listeners.size === 0 && device.timer) {
      clearInterval(device.timer);
      device.timer = undefined;
    }
  };
}

function hasControl(experiment: Experiment, id: string): boolean {
  return experiment.controls.some((control) => control.id === id);
}

function targetFor(measurand: MeasurandSpec, device: MockDevice): number {
  const { experiment, switches } = device;
  const span = measurand.max - measurand.min;
  const main = switches.main_supply === true;
  if (!main) return 0;

  const machine = hasControl(experiment, "machine_supply") ? switches.machine_supply === true : true;
  const field = hasControl(experiment, "field_supply") ? switches.field_supply === true : true;
  const load = hasControl(experiment, "load") ? switches.load === true : false;
  const hints = experiment.simulation ?? {};

  switch (measurand.key) {
    case "voltage":
      return measurand.min + span * (machine ? 0.9 : 0.88);
    case "field_current":
      return field ? measurand.min + span * 0.78 : 0;
    case "speed": {
      if (!machine || !field) return 0;
      let target = span * 0.94;
      if (load) target *= hints.loadSpeedFactor ?? 0.88;
      return measurand.min + target;
    }
    case "torque":
      if (!machine || !field) return 0;
      return measurand.min + span * (load ? 0.72 : 0.08);
    case "current": {
      if (!machine) return span * 0.04;
      return measurand.min + span * (load ? (hints.loadCurrentFactor ?? 0.8) : 0.28);
    }
    case "power": {
      if (!machine) return span * 0.02;
      return measurand.min + span * (load ? 0.78 : 0.2);
    }
    default:
      return machine ? measurand.min + span * 0.5 : 0;
  }
}

function tick(device: MockDevice): void {
  const values: Record<string, number> = {};
  for (const measurand of device.experiment.measurands) {
    const span = measurand.max - measurand.min;
    const target = targetFor(measurand, device);
    const previous = device.values[measurand.key] ?? measurand.min;
    const noise = (Math.random() - 0.5) * span * 0.016;
    let next = previous + (target - previous) * 0.28 + (target > 0 ? noise : 0);
    next = Math.min(measurand.max, Math.max(measurand.min, next));
    if (target === 0 && next < span * 0.006) next = 0;
    values[measurand.key] = Number(next.toFixed(measurand.precision + 1));
  }
  device.values = values;
  const telemetry: ExperimentTelemetry = {
    sessionId: device.sessionId,
    laboratoryId: device.laboratoryId,
    timestamp: Date.now(),
    values,
  };
  for (const listener of device.listeners) listener(telemetry);
}
