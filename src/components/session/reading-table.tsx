"use client";

import { Plus, TableProperties, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { formatTime, formatValue } from "@/lib/format";
import type { Experiment, ExperimentReading } from "@/types";

export function ReadingTable({
  experiment,
  readings,
  onAdd,
  onDelete,
  addDisabled = false,
  addDisabledReason,
  readOnly = false,
}: {
  experiment: Experiment;
  readings: ExperimentReading[];
  onAdd?: () => void;
  onDelete?: (index: number) => void;
  addDisabled?: boolean;
  addDisabledReason?: string;
  readOnly?: boolean;
}) {
  return (
    <Card>
      <CardHeader className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <CardTitle>{readOnly ? "Recorded readings" : "Take reading"}</CardTitle>
          {!readOnly && (
            <p className="mt-0.5 text-xs text-slate-500">
              Snapshots the live instrument values into your observation table.
            </p>
          )}
        </div>
        {!readOnly && onAdd && (
          <div className="flex items-center gap-2">
            {addDisabled && addDisabledReason && (
              <span className="text-xs text-slate-400">{addDisabledReason}</span>
            )}
            <Button size="sm" onClick={onAdd} disabled={addDisabled} className="print-hide">
              <Plus className="size-4" aria-hidden />
              Add reading
            </Button>
          </div>
        )}
      </CardHeader>
      <CardContent className="p-0">
        {readings.length === 0 ? (
          <EmptyState
            icon={TableProperties}
            title="No readings recorded"
            description={
              readOnly
                ? "This session ended without recorded readings."
                : "Set your operating condition, wait for the values to settle, then add a reading."
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-left text-xs font-medium uppercase tracking-wide text-slate-500">
                  <th className="px-5 py-2.5">No.</th>
                  <th className="px-4 py-2.5">Time</th>
                  {experiment.measurands.map((measurand) => (
                    <th key={measurand.key} className="px-4 py-2.5 text-right">
                      {measurand.label}
                      <span className="ml-1 font-mono normal-case text-slate-400">
                        ({measurand.unit})
                      </span>
                    </th>
                  ))}
                  {!readOnly && <th className="px-4 py-2.5" />}
                </tr>
              </thead>
              <tbody>
                {readings.map((reading, index) => (
                  <tr
                    key={reading.timestamp + index}
                    className="border-b border-slate-100 last:border-0"
                  >
                    <td className="px-5 py-2.5 font-mono text-xs text-slate-500">
                      {index + 1}
                    </td>
                    <td className="px-4 py-2.5 font-mono text-xs text-slate-500">
                      {formatTime(reading.timestamp)}
                    </td>
                    {experiment.measurands.map((measurand) => {
                      const value = reading.values[measurand.key];
                      return (
                        <td
                          key={measurand.key}
                          className="px-4 py-2.5 text-right font-mono tabular-nums text-slate-800"
                        >
                          {typeof value === "number"
                            ? formatValue(value, measurand.precision)
                            : "—"}
                        </td>
                      );
                    })}
                    {!readOnly && (
                      <td className="px-4 py-2.5 text-right">
                        <button
                          type="button"
                          aria-label={`Delete reading ${index + 1}`}
                          onClick={() => onDelete?.(index)}
                          className="rounded-md p-1 text-slate-300 hover:bg-red-50 hover:text-red-600"
                        >
                          <Trash2 className="size-4" aria-hidden />
                        </button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
