"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  CheckCircle2,
  Download,
  FileX2,
  Printer,
  XCircle,
} from "lucide-react";
import { AppHeader } from "@/components/layout/app-header";
import { PageContainer } from "@/components/layout/page-container";
import { useAuth } from "@/components/providers/auth-provider";
import { ReadingTable } from "@/components/session/reading-table";
import { SessionCharts } from "@/components/session/session-charts";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { getExperimentById } from "@/data/experiments";
import { getLaboratoryById } from "@/data/laboratories";
import { buildReadingsCsv, downloadTextFile } from "@/lib/csv";
import { formatDateTime, formatDurationBetween } from "@/lib/format";
import { getHistorySession, getSession } from "@/services/sessionService";
import type { Experiment, ExperimentSession } from "@/types";

function MetaRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline justify-between gap-4 py-2">
      <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">
        {label}
      </dt>
      <dd className="text-right text-sm font-medium text-slate-900">{value}</dd>
    </div>
  );
}

export default function SessionResultsPage() {
  const params = useParams<{ sessionId: string }>();
  const sessionId = params.sessionId;
  const router = useRouter();
  const { student, ready } = useAuth();

  const [loading, setLoading] = useState(true);
  const [session, setSession] = useState<ExperimentSession | null>(null);
  const [experiment, setExperiment] = useState<Experiment | null>(null);

  useEffect(() => {
    if (!ready) return;
    let alive = true;

    async function load() {
      let found = await getSession(sessionId);
      if (!found && student) {
        found = await getHistorySession(student.id, sessionId);
      }
      if (!alive) return;

      if (found && found.status !== "COMPLETED" && found.status !== "CANCELLED") {
        // Session is still live — results are not ready yet.
        router.replace(`/experiment-session/${sessionId}`);
        return;
      }

      setSession(found);
      setExperiment(found ? getExperimentById(found.experimentId) ?? null : null);
      setLoading(false);
    }

    void load();
    return () => {
      alive = false;
    };
  }, [ready, sessionId, student, router]);

  if (loading) {
    return (
      <div className="min-h-dvh bg-white">
        <AppHeader />
        <PageContainer className="py-8">
          <Skeleton className="h-24 w-full" />
          <div className="mt-6 grid gap-6 lg:grid-cols-3">
            <Skeleton className="h-64 lg:col-span-1" />
            <Skeleton className="h-64 lg:col-span-2" />
          </div>
        </PageContainer>
      </div>
    );
  }

  if (!session || !experiment) {
    return (
      <div className="min-h-dvh bg-white">
        <AppHeader />
        <PageContainer className="py-16">
          <EmptyState
            icon={FileX2}
            title="Session not found"
            description="This session does not exist or belongs to a different account."
            action={
              <Link href="/dashboard">
                <Button variant="secondary">Back to dashboard</Button>
              </Link>
            }
          />
        </PageContainer>
      </div>
    );
  }

  const completed = session.status === "COMPLETED";
  const laboratory = getLaboratoryById(session.laboratoryId);

  const handleDownloadCsv = () => {
    downloadTextFile(`${session.id}-readings.csv`, buildReadingsCsv(session, experiment));
  };

  return (
    <div className="min-h-dvh bg-white">
      <div className="print-hide">
        <AppHeader />
      </div>

      <PageContainer className="py-8">
        {/* Outcome banner */}
        <div
          className={
            completed
              ? "flex flex-wrap items-center justify-between gap-4 rounded-lg border border-emerald-200 bg-emerald-50 px-5 py-4"
              : "flex flex-wrap items-center justify-between gap-4 rounded-lg border border-slate-200 bg-slate-50 px-5 py-4"
          }
        >
          <div className="flex items-start gap-3">
            {completed ? (
              <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-emerald-600" aria-hidden />
            ) : (
              <XCircle className="mt-0.5 size-5 shrink-0 text-slate-500" aria-hidden />
            )}
            <div>
              <h1 className="text-base font-semibold text-slate-900">
                {completed ? "Experiment completed" : "Session cancelled"}
              </h1>
              <p className="mt-0.5 text-sm text-slate-600">
                {completed
                  ? `${experiment.name} — report generated from ${session.readings.length} recorded reading${session.readings.length === 1 ? "" : "s"}.`
                  : `${experiment.name} was ended before completion. Recorded data is preserved below.`}
              </p>
            </div>
          </div>
          <div className="print-hide flex items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={handleDownloadCsv}
              disabled={session.readings.length === 0}
            >
              <Download className="size-4" aria-hidden />
              Download CSV
            </Button>
            <Button variant="secondary" size="sm" onClick={() => window.print()}>
              <Printer className="size-4" aria-hidden />
              Print report
            </Button>
          </div>
        </div>

        <div className="mt-6 grid gap-6 lg:grid-cols-3">
          {/* Session metadata */}
          <Card className="lg:col-span-1 lg:self-start">
            <CardHeader>
              <CardTitle>Session record</CardTitle>
            </CardHeader>
            <CardContent className="pt-0">
              <dl className="divide-y divide-slate-100">
                <MetaRow label="Session id" value={session.id} />
                <MetaRow label="Experiment" value={`${experiment.code} · ${experiment.name}`} />
                <MetaRow label="Laboratory" value={laboratory?.name ?? session.laboratoryId} />
                <MetaRow label="Student" value={student?.name ?? session.studentId} />
                <MetaRow label="Started" value={formatDateTime(session.startedAt)} />
                <MetaRow
                  label="Duration"
                  value={formatDurationBetween(session.startedAt, session.endedAt)}
                />
              </dl>
            </CardContent>
          </Card>

          {/* Calculated results */}
          <div className="lg:col-span-2">
            {session.results && session.results.length > 0 ? (
              <Card>
                <CardHeader>
                  <CardTitle>Calculated results</CardTitle>
                </CardHeader>
                <CardContent className="pt-0">
                  <div className="grid gap-3 sm:grid-cols-2">
                    {session.results.map((result) => (
                      <div
                        key={result.label}
                        className="rounded-md border border-slate-200 bg-slate-50/60 px-4 py-3"
                      >
                        <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                          {result.label}
                        </p>
                        <p className="mt-1 font-mono text-lg font-semibold tabular-nums text-slate-900">
                          {result.value}
                        </p>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            ) : (
              <Card>
                <CardHeader>
                  <CardTitle>Calculated results</CardTitle>
                </CardHeader>
                <CardContent className="pt-0">
                  <p className="text-sm text-slate-500">
                    {completed
                      ? "Not enough readings were recorded to compute summary results."
                      : "Results are only computed for completed sessions."}
                  </p>
                </CardContent>
              </Card>
            )}
          </div>
        </div>

        {/* Observation table */}
        <div className="mt-6">
          <ReadingTable experiment={experiment} readings={session.readings} readOnly />
        </div>

        {/* Characteristic curves */}
        {session.readings.length > 0 && (
          <div className="mt-6">
            <SessionCharts experiment={experiment} readings={session.readings} />
          </div>
        )}

        <div className="print-hide mt-8">
          <Link href="/dashboard">
            <Button variant="ghost">
              <ArrowLeft className="size-4" aria-hidden />
              Back to dashboard
            </Button>
          </Link>
        </div>
      </PageContainer>
    </div>
  );
}
