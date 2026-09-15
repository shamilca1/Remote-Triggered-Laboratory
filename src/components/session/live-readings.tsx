"use client";

import { StatusDot } from "@/components/ui/badge";
import { formatValue } from "@/lib/format";
import { cn } from "@/lib/cn";
import type { MeasurandSpec, TelemetryQuality } from "@/types";

export function LiveReadings({
  measurands,
  values,
  quality,
}: {
  measurands: MeasurandSpec[];
  values: Record<string, number> | null;
  quality: TelemetryQuality;
}) {
  const tone = quality === "LIVE" ? "green" : quality === "STALE" ? "amber" : "red";
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
      {measurands.map((measurand) => {
        const value = values?.[measurand.key];
        return (
          <div
            key={measurand.key}
            className={cn(
              "rounded-lg border border-slate-200 bg-white px-4 py-3.5 transition-opacity",
              quality === "DISCONNECTED" && "opacity-50"
            )}
          >
            <div className="flex items-center justify-between gap-2">
              <p className="truncate text-xs font-medium text-slate-500">
                {measurand.label}
              </p>
              <StatusDot tone={tone} pulse={quality === "LIVE"} />
            </div>
            <p className="mt-1.5 font-mono text-2xl font-semibold tabular-nums leading-none text-slate-900">
              {typeof value === "number" ? formatValue(value, measurand.precision) : "--"}
            </p>
            <p className="mt-1 font-mono text-[11px] text-slate-400">{measurand.unit}</p>
          </div>
        );
      })}
    </div>
  );
}
