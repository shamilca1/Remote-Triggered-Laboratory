"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  CircleDot,
  Clock,
  FlaskConical,
} from "lucide-react";
import { AppHeader } from "@/components/layout/app-header";
import { PageContainer } from "@/components/layout/page-container";
import { useAuth } from "@/components/providers/auth-provider";
import { HistoryTable } from "@/components/dashboard/history-table";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { getExperimentById } from "@/data/experiments";
import { formatDate } from "@/lib/format";
import {
  listHistory,
  loadActiveState,
  type ActiveSessionState,
} from "@/services/sessionService";
import type { ExperimentSession } from "@/types";

interface StatCardProps {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: string;
  detail?: string;
}

function StatCard({ icon: Icon, label, value, detail }: StatCardProps) {
  return (
    <Card>
      <CardContent className="flex items-start gap-3.5 py-4">
        <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-md border border-slate-200 bg-slate-50">
          <Icon className="size-4.5 text-slate-500" />
        </span>
        <div className="min-w-0">
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
            {label}
          </p>
          <p className="mt-1 truncate text-xl font-semibold tabular-nums text-slate-900">
            {value}
          </p>
          {detail && <p className="mt-0.5 truncate text-xs text-slate-500">{detail}</p>}
        </div>
      </CardContent>
    </Card>
  );
}

export default function DashboardPage() {
  const { student } = useAuth();
  const [sessions, setSessions] = useState<ExperimentSession[] | null>(null);
  const [active, setActive] = useState<ActiveSessionState | null>(null);
  const [mqttMessage, setMqttMessage] = useState<string>("");
  useEffect(() => {
    if (!student) return;
    let cancelled = false;
    setActive(loadActiveState());
    listHistory(student.id).then((history) => {
      if (!cancelled) setSessions(history);
    });
    return () => {
      cancelled = true;
    };
  }, [student]);

  useEffect(() => {
    const eventSource = new EventSource("/api/mqtt");

    eventSource.onmessage = (event) => {
      setMqttMessage(event.data);
    };

    eventSource.onerror = () => {
      eventSource.close();
    };

    return () => {
      eventSource.close();
    };
  }, []);

  const stats = useMemo(() => {
    const history = sessions ?? [];
    const completed = history.filter((s) => s.status === "COMPLETED");
    const last = history[0];
    return {
      completed: completed.length,
      inProgress: active ? 1 : 0,
      total: history.length + (active ? 1 : 0),
      lastName: last ? getExperimentById(last.experimentId)?.name ?? "—" : "—",
      lastDate: last ? formatDate(last.startedAt) : undefined,
    };
  }, [sessions, active]);

  const activeExperiment = active
    ? getExperimentById(active.session.experimentId)
    : undefined;

  return (
    <div className="min-h-dvh bg-slate-50/60">
      <AppHeader />
      <PageContainer className="py-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              {student ? `Welcome back, ${student.name.split(" ")[0]}` : "Dashboard"}
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Reserve a setup, run your experiment and collect your readings.
            </p>
          </div>
          {mqttMessage && (
            <p className="mt-2 text-sm text-slate-600">
              Latest MQTT message:{" "}
              <span className="font-medium text-slate-900">{mqttMessage}</span>
            </p>
          )}
          <Link href="/experiments">
            <Button size="lg">
              Start new experiment
              <ArrowRight className="size-4" aria-hidden />
            </Button>
          </Link>
        </div>

        {active && activeExperiment && (
          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-blue-200 bg-blue-50 px-5 py-4">
            <div className="flex items-center gap-3">
              <CircleDot className="size-5 text-blue-700" aria-hidden />
              <div>
                <p className="text-sm font-semibold text-blue-900">
                  Experiment in progress — {activeExperiment.name}
                </p>
                <p className="font-mono text-xs text-blue-700">
                  Session {active.session.id}
                </p>
              </div>
            </div>
            <Link href={`/experiment-session/${active.session.id}`}>
              <Button size="sm">Resume experiment</Button>
            </Link>
          </div>
        )}

        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            icon={CheckCircle2}
            label="Experiments completed"
            value={sessions ? String(stats.completed) : "…"}
          />
          <StatCard
            icon={CircleDot}
            label="In progress"
            value={String(stats.inProgress)}
          />
          <StatCard
            icon={Clock}
            label="Total lab sessions"
            value={sessions ? String(stats.total) : "…"}
          />
          <StatCard
            icon={FlaskConical}
            label="Last experiment"
            value={stats.lastName}
            detail={stats.lastDate}
          />
        </div>

        <Card className="mt-6">
          <CardHeader className="flex flex-wrap items-center justify-between gap-2">
            <CardTitle>Previous experiments</CardTitle>
            <span className="text-xs text-slate-400">
              {sessions ? `${sessions.length} sessions` : ""}
            </span>
          </CardHeader>
          {sessions === null ? (
            <div className="space-y-3 px-5 py-5">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-2/3" />
            </div>
          ) : (
            <HistoryTable sessions={sessions} />
          )}
        </Card>
      </PageContainer>
    </div>
  );
}
