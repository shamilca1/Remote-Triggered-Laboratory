import type { Experiment, ExperimentReading, ExperimentResultSummary } from "@/types";
import { formatValue } from "./format";

/**
 * Generic post-processing over recorded readings. Experiment-specific
 * calculations (equivalent-circuit parameters, regulation, etc.) plug in
 * here later, keyed by experiment id.
 */
export function computeResults(
  experiment: Experiment,
  readings: ExperimentReading[]
): ExperimentResultSummary[] {
  const out: ExperimentResultSummary[] = [
    { label: "Readings recorded", value: String(readings.length) },
  ];
  if (readings.length === 0) return out;

  const series = (key: string) =>
    readings
      .map((r) => r.values[key])
      .filter((v): v is number => typeof v === "number" && Number.isFinite(v));

  for (const m of experiment.measurands) {
    const values = series(m.key);
    if (values.length === 0) continue;
    const mean = values.reduce((a, b) => a + b, 0) / values.length;
    const min = Math.min(...values);
    const max = Math.max(...values);
    out.push({
      label: `${m.label} — mean (range)`,
      value: `${formatValue(mean, m.precision)} ${m.unit} (${formatValue(min, m.precision)}–${formatValue(max, m.precision)})`,
    });
  }

  const has = (key: string) => experiment.measurands.some((m) => m.key === key);
  if (has("speed") && has("torque")) {
    const peak = readings.reduce((best, r) =>
      (r.values.torque ?? 0) > (best.values.torque ?? 0) ? r : best
    );
    const speed = peak.values.speed ?? 0;
    const torque = peak.values.torque ?? 0;
    const mechanicalOutput = (2 * Math.PI * speed * torque) / 60;
    out.push({
      label: "Mechanical output at peak load",
      value: `${formatValue(mechanicalOutput, 0)} W`,
    });
    const input = peak.values.power ?? 0;
    if (has("power") && input > 0) {
      const efficiency = Math.min(100, Math.max(0, (mechanicalOutput / input) * 100));
      out.push({
        label: "Efficiency at peak load",
        value: `${formatValue(efficiency, 1)} %`,
      });
    }
  }
  return out;
}
