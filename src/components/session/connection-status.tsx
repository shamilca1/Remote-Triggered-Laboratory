"use client";

import { StatusDot } from "@/components/ui/badge";
import type { TelemetryQuality } from "@/types";

const labels: Record<TelemetryQuality, string> = {
  LIVE: "Laboratory connected",
  STALE: "Signal delayed",
  DISCONNECTED: "Laboratory disconnected",
};

export function ConnectionStatusPill({ quality }: { quality: TelemetryQuality }) {
  const tone = quality === "LIVE" ? "green" : quality === "STALE" ? "amber" : "red";
  return (
    <span className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-medium text-slate-700">
      <StatusDot tone={tone} pulse={quality === "LIVE"} />
      {labels[quality]}
    </span>
  );
}
