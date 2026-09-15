"use client";

import Link from "next/link";
import { FlaskConical } from "lucide-react";
import { getExperimentById } from "@/data/experiments";
import { getLaboratoryById } from "@/data/laboratories";
import { formatDate, formatDurationBetween } from "@/lib/format";
import type { ExperimentSession } from "@/types";
import { SessionStatusBadge } from "@/components/experiments/status-badge";
import { EmptyState } from "@/components/ui/empty-state";
import { Button } from "@/components/ui/button";

export function HistoryTable({ sessions }: { sessions: ExperimentSession[] }) {
  if (sessions.length === 0) {
    return (
      <EmptyState
        icon={FlaskConical}
        title="No experiments yet"
        description="Your completed laboratory sessions will appear here with their readings and results."
        action={
          <Link href="/experiments">
            <Button size="sm">Start new experiment</Button>
          </Link>
        }
      />
    );
  }

  return (
    <>
      {/* Desktop table */}
      <div className="hidden overflow-x-auto md:block">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-slate-200 text-left text-xs font-medium uppercase tracking-wide text-slate-500">
              <th className="px-5 py-3">Experiment</th>
              <th className="px-4 py-3">Laboratory</th>
              <th className="px-4 py-3">Date</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Duration</th>
              <th className="px-4 py-3">Readings</th>
              <th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody>
            {sessions.map((session) => {
              const experiment = getExperimentById(session.experimentId);
              const laboratory = getLaboratoryById(session.laboratoryId);
              return (
                <tr
                  key={session.id}
                  className="border-b border-slate-100 last:border-0 hover:bg-slate-50/60"
                >
                  <td className="px-5 py-3.5">
                    <p className="font-medium text-slate-900">
                      {experiment?.name ?? session.experimentId}
                    </p>
                    <p className="font-mono text-xs text-slate-400">{session.id}</p>
                  </td>
                  <td className="px-4 py-3.5 text-slate-600">
                    {laboratory?.name ?? session.laboratoryId}
                  </td>
                  <td className="px-4 py-3.5 text-slate-600">
                    {formatDate(session.startedAt)}
                  </td>
                  <td className="px-4 py-3.5">
                    <SessionStatusBadge status={session.status} />
                  </td>
                  <td className="px-4 py-3.5 text-slate-600">
                    {formatDurationBetween(session.startedAt, session.endedAt)}
                  </td>
                  <td className="px-4 py-3.5 text-slate-600">
                    {session.readings.length > 0
                      ? `${session.readings.length} recorded`
                      : "—"}
                  </td>
                  <td className="px-4 py-3.5 text-right">
                    <Link
                      href={`/experiment-session/${session.id}/results`}
                      className="text-sm font-medium text-blue-700 hover:text-blue-800"
                    >
                      View details
                    </Link>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Mobile cards */}
      <ul className="divide-y divide-slate-100 md:hidden">
        {sessions.map((session) => {
          const experiment = getExperimentById(session.experimentId);
          const laboratory = getLaboratoryById(session.laboratoryId);
          return (
            <li key={session.id} className="px-5 py-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-sm font-medium text-slate-900">
                    {experiment?.name ?? session.experimentId}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-500">
                    {laboratory?.name} · {formatDate(session.startedAt)} ·{" "}
                    {formatDurationBetween(session.startedAt, session.endedAt)}
                  </p>
                </div>
                <SessionStatusBadge status={session.status} />
              </div>
              <Link
                href={`/experiment-session/${session.id}/results`}
                className="mt-2 inline-block text-sm font-medium text-blue-700"
              >
                View details
              </Link>
            </li>
          );
        })}
      </ul>
    </>
  );
}
