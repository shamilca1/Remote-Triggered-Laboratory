import type { Experiment, ExperimentReading, ExperimentSession } from "@/types";
import { formatTime } from "./format";

export function buildReadingsCsv(
  session: ExperimentSession,
  experiment: Experiment
): string {
  const header = ["No.", "Time", ...experiment.measurands.map((m) => `${m.label} (${m.unit})`)];
  const rows = session.readings.map((reading: ExperimentReading, index: number) => [
    String(index + 1),
    formatTime(reading.timestamp),
    ...experiment.measurands.map((m) => {
      const v = reading.values[m.key];
      return typeof v === "number" ? v.toFixed(m.precision) : "";
    }),
  ]);
  const meta = [
    ["Experiment", experiment.name],
    ["Session", session.id],
    ["Student", session.studentId],
    ["Started", session.startedAt],
    ["Ended", session.endedAt ?? ""],
    [],
  ];
  return [...meta, header, ...rows]
    .map((row) => row.map((cell) => `"${String(cell).replaceAll('"', '""')}"`).join(","))
    .join("\n");
}

export function downloadTextFile(filename: string, content: string, mime = "text/csv"): void {
  const blob = new Blob([content], { type: `${mime};charset=utf-8` });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
}
