"use client";

import { useMemo, useState } from "react";
import { LineChart as LineChartIcon } from "lucide-react";
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { cn } from "@/lib/cn";
import type { ChartSpec, Experiment, ExperimentReading } from "@/types";

function chartData(chart: ChartSpec, readings: ExperimentReading[]) {
  return readings
    .map((reading) => ({
      x: reading.values[chart.xKey],
      y: reading.values[chart.yKey],
    }))
    .filter(
      (point): point is { x: number; y: number } =>
        typeof point.x === "number" && typeof point.y === "number"
    )
    .sort((a, b) => a.x - b.x);
}

export function SessionCharts({
  experiment,
  readings,
}: {
  experiment: Experiment;
  readings: ExperimentReading[];
}) {
  const [activeId, setActiveId] = useState(experiment.charts[0]?.id ?? "");
  const active = experiment.charts.find((chart) => chart.id === activeId) ?? experiment.charts[0];
  const data = useMemo(
    () => (active ? chartData(active, readings) : []),
    [active, readings]
  );

  if (!active) return null;

  return (
    <Card>
      <CardHeader className="flex flex-wrap items-center justify-between gap-3">
        <CardTitle>Characteristic curves</CardTitle>
        <div className="flex flex-wrap gap-1" role="tablist" aria-label="Experiment graphs">
          {experiment.charts.map((chart) => (
            <button
              key={chart.id}
              type="button"
              role="tab"
              aria-selected={chart.id === active.id}
              onClick={() => setActiveId(chart.id)}
              className={cn(
                "rounded-md px-2.5 py-1 text-xs font-medium transition-colors",
                chart.id === active.id
                  ? "bg-blue-50 text-blue-700"
                  : "text-slate-500 hover:bg-slate-100 hover:text-slate-800"
              )}
            >
              {chart.title}
            </button>
          ))}
        </div>
      </CardHeader>
      <CardContent>
        {data.length < 2 ? (
          <EmptyState
            icon={LineChartIcon}
            title="Not enough points to plot"
            description={`Record at least two readings with ${active.xLabel.toLowerCase()} and ${active.yLabel.toLowerCase()} to draw ${active.title.toLowerCase()}.`}
          />
        ) : (
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={data} margin={{ top: 8, right: 16, bottom: 18, left: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis
                  dataKey="x"
                  type="number"
                  domain={["auto", "auto"]}
                  tick={{ fontSize: 11, fill: "#64748b", fontFamily: "IBM Plex Mono, monospace" }}
                  label={{
                    value: active.xLabel,
                    position: "insideBottom",
                    offset: -12,
                    style: { fontSize: 11, fill: "#64748b" },
                  }}
                  stroke="#cbd5e1"
                />
                <YAxis
                  dataKey="y"
                  type="number"
                  domain={["auto", "auto"]}
                  tick={{ fontSize: 11, fill: "#64748b", fontFamily: "IBM Plex Mono, monospace" }}
                  label={{
                    value: active.yLabel,
                    angle: -90,
                    position: "insideLeft",
                    style: { fontSize: 11, fill: "#64748b", textAnchor: "middle" },
                  }}
                  stroke="#cbd5e1"
                  width={64}
                />
                <Tooltip
                  formatter={(value: number | string) => [String(value), active.yLabel]}
                  labelFormatter={(label) => `${active.xLabel}: ${label}`}
                  contentStyle={{
                    fontSize: 12,
                    borderRadius: 8,
                    border: "1px solid #e2e8f0",
                    fontFamily: "IBM Plex Mono, monospace",
                  }}
                />
                <Line
                  type="monotone"
                  dataKey="y"
                  stroke="#1d4ed8"
                  strokeWidth={2}
                  dot={{ r: 3, fill: "#1d4ed8" }}
                  isAnimationActive={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
