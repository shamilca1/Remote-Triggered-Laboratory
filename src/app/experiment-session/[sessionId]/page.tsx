"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { OctagonX, SearchX } from "lucide-react";
import { AppHeader } from "@/components/layout/app-header";
import { PageContainer } from "@/components/layout/page-container";
import { useAuth } from "@/components/providers/auth-provider";
import { ControlPanel } from "@/components/session/control-panel";
import { ConnectionStatusPill } from "@/components/session/connection-status";
import { LiveReadings } from "@/components/session/live-readings";
import { ReadingTable } from "@/components/session/reading-table";
import { SessionCharts } from "@/components/session/session-charts";
import { SessionTimer } from "@/components/session/session-timer";
import {
  SetupProgress,
  type SetupStep,
  type SetupStepState,
} from "@/components/session/setup-progress";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog } from "@/components/ui/dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/components/ui/toast";
import { getExperimentById } from "@/data/experiments";
import { getLaboratoryById } from "@/data/laboratories";
import { delay, jitter } from "@/lib/delay";
import {
  getSession,
  loadActiveState,
  persistActiveState,
  stopExperiment,
} from "@/services/sessionService";
import { mqttClient, sendExperimentCommand } from "@/services/mqttService";
import type {
  ControlSpec,
  Experiment,
  ExperimentReading,
  ExperimentSession,
  Laboratory,
  TelemetryQuality,
} from "@/types";

const SETUP_STEPS: Array<{ id: string; label: string }> = [
  { id: "reserved", label: "Laboratory reserved" },
  { id: "controller", label: "Controller connected" },
  { id: "config", label: "Experiment configuration sent" },
  { id: "wiring", label: "Configuring connections" },
  { id: "ready", label: "Setup ready" },
];

type Phase = "loading" | "setup" | "running" | "notfound";

export default function ExperimentSessionPage() {
  const params = useParams<{ sessionId: string }>();
  const router = useRouter();
  const { push } = useToast();

  const [phase, setPhase] = useState<Phase>("loading");
  const [session, setSession] = useState<ExperimentSession | null>(null);
  const [stepStates, setStepStates] = useState<Record<string, SetupStepState>>({});
  const [setupError, setSetupError] = useState<string | null>(null);
  const [aborting, setAborting] = useState(false);
  const setupRunningRef = useRef(false);

  const experiment = session ? getExperimentById(session.experimentId) : undefined;
  const laboratory = session ? getLaboratoryById(session.laboratoryId) : undefined;

  useEffect(() => {
    let cancelled = false;
    getSession(params.sessionId).then((loaded) => {
      if (cancelled) return;
      if (!loaded) {
        setPhase("notfound");
        return;
      }
      if (loaded.status === "COMPLETED" || loaded.status === "CANCELLED") {
        router.replace(`/experiment-session/${loaded.id}/results`);
        return;
      }
      setSession(loaded);
      const active = loadActiveState(loaded.id);
      setPhase(active?.setupDone ? "running" : "setup");
    });
    return () => {
      cancelled = true;
    };
  }, [params.sessionId, router]);

  const runSetup = useCallback(async () => {
    if (!session || !experiment) return;
    setupRunningRef.current = true;
    setSetupError(null);
    const states: Record<string, SetupStepState> = Object.fromEntries(
      SETUP_STEPS.map((step) => [step.id, "pending"])
    );
    const apply = () => setStepStates({ ...states });
    const mark = (id: string, state: SetupStepState) => {
      states[id] = state;
      apply();
    };

    try {
      mark("reserved", "done");
      mark("controller", "active");
      await sendExperimentCommand(session, "CONNECT");
      await delay(jitter(500, 400));
      mark("controller", "done");

      mark("config", "active");
      await sendExperimentCommand(session, "CONFIGURE", {
        experimentId: experiment.id,
        switches: loadActiveState(session.id)?.switches ?? {},
      });
      mark("config", "done");

      mark("wiring", "active");
      await delay(jitter(1400, 900));
      // Mock hardware fault so the failure path stays exercised.
      if (Math.random() < 0.12) {
        throw new Error(
          "The controller reported a wiring verification fault. The setup has not been energised."
        );
      }
      mark("wiring", "done");

      mark("ready", "active");
      await delay(400);
      mark("ready", "done");

      const active = loadActiveState(session.id);
      persistActiveState({
        session,
        switches: active?.switches ?? {},
        readings: active?.readings ?? [],
        setupDone: true,
      });
      await delay(350);
      setPhase("running");
    } catch (cause) {
      setSetupError(
        cause instanceof Error ? cause.message : "The laboratory setup could not be configured."
      );
    } finally {
      setupRunningRef.current = false;
    }
  }, [session, experiment]);

  useEffect(() => {
    if (phase === "setup" && !setupRunningRef.current) {
      void runSetup();
    }
  }, [phase, runSetup]);

  const abortSetup = useCallback(async () => {
    if (!session || !experiment) return;
    setAborting(true);
    await stopExperiment(session, experiment, [], { cancelled: true });
    push({ title: "Session cancelled", description: "The laboratory setup was released." });
    router.replace("/dashboard");
  }, [session, experiment, push, router]);

  const steps: SetupStep[] = useMemo(
    () =>
      SETUP_STEPS.map((step) => ({
        ...step,
        state: stepStates[step.id] ?? "pending",
      })),
    [stepStates]
  );

  if (phase === "notfound") {
    return (
      <div className="min-h-dvh bg-slate-50/60">
        <AppHeader />
        <PageContainer className="py-12">
          <Card>
            <EmptyState
              icon={SearchX}
              title="Session not found"
              description="This experiment session does not exist or belongs to another student."
              action={
                <Link href="/dashboard">
                  <Button size="sm">Back to dashboard</Button>
                </Link>
              }
            />
          </Card>
        </PageContainer>
      </div>
    );
  }

  if (phase === "loading" || !session || !experiment || !laboratory) {
    return (
      <div className="min-h-dvh bg-slate-50/60">
        <AppHeader />
        <PageContainer className="py-12">
          <Skeleton className="mx-auto h-72 w-full max-w-md" />
        </PageContainer>
      </div>
    );
  }

  if (phase === "setup") {
    return (
      <div className="min-h-dvh bg-slate-50/60">
        <AppHeader />
        <PageContainer className="py-12">
          <SetupProgress
            steps={steps}
            error={setupError}
            onRetry={() => void runSetup()}
            onAbort={() => void abortSetup()}
            aborting={aborting}
          />
        </PageContainer>
      </div>
    );
  }

  return (
    <RunningSession session={session} experiment={experiment} laboratory={laboratory} />
  );
}

function RunningSession({
  session,
  experiment,
  laboratory,
}: {
  session: ExperimentSession;
  experiment: Experiment;
  laboratory: Laboratory;
}) {
  const router = useRouter();
  const { push } = useToast();
  const { student } = useAuth();

  const [switches, setSwitches] = useState<Record<string, boolean>>(
    () => loadActiveState(session.id)?.switches ?? {}
  );
  const [readings, setReadings] = useState<ExperimentReading[]>(
    () => loadActiveState(session.id)?.readings ?? []
  );
  const [pendingControl, setPendingControl] = useState<string | null>(null);
  const [liveValues, setLiveValues] = useState<Record<string, number> | null>(null);
  const [quality, setQuality] = useState<TelemetryQuality>("DISCONNECTED");
  const [endOpen, setEndOpen] = useState(false);
  const [ending, setEnding] = useState(false);
  const lastTelemetryRef = useRef(0);
  const liveValuesRef = useRef<Record<string, number> | null>(null);

  const persist = useCallback(
    (nextSwitches: Record<string, boolean>, nextReadings: ExperimentReading[]) => {
      persistActiveState({
        session,
        switches: nextSwitches,
        readings: nextReadings,
        setupDone: true,
      });
    },
    [session]
  );

  // Telemetry uplink — the mock device stands in for broker-delivered data.
  useEffect(() => {
    void mqttClient.publishCommand({
      sessionId: session.id,
      laboratoryId: session.laboratoryId,
      command: "CONFIGURE",
      parameters: { experimentId: experiment.id, switches },
      issuedAt: new Date().toISOString(),
    });
    const unsubscribe = mqttClient.subscribeToTelemetry(session.id, (telemetry) => {
      lastTelemetryRef.current = telemetry.timestamp;
      liveValuesRef.current = telemetry.values;
      setLiveValues(telemetry.values);
    });
    const qualityTimer = setInterval(() => {
      const age = Date.now() - lastTelemetryRef.current;
      setQuality(age < 2500 ? "LIVE" : age < 6000 ? "STALE" : "DISCONNECTED");
    }, 1000);
    return () => {
      unsubscribe();
      clearInterval(qualityTimer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session.id, experiment.id]);

  const dependentsOf = useCallback(
    (controlId: string): ControlSpec[] => {
      const direct = experiment.controls.filter((c) => c.interlock === controlId);
      return direct.flatMap((c) => [c, ...dependentsOf(c.id)]);
    },
    [experiment.controls]
  );

  const toggle = useCallback(
    async (control: ControlSpec, next: boolean) => {
      setPendingControl(control.id);
      try {
        await sendExperimentCommand(session, "SET_SWITCH", {
          control: control.id,
          state: next,
        });
        let updated: Record<string, boolean> = { ...switches, [control.id]: next };
        if (!next) {
          // De-energising a supply drops everything interlocked behind it.
          for (const dependent of dependentsOf(control.id)) {
            if (updated[dependent.id]) {
              updated = { ...updated, [dependent.id]: false };
              try {
                await sendExperimentCommand(session, "SET_SWITCH", {
                  control: dependent.id,
                  state: false,
                });
              } catch {
                // The mock device is de-energised regardless.
              }
            }
          }
        }
        setSwitches(updated);
        persist(updated, readings);
      } catch (cause) {
        push({
          title: `${control.label} not switched`,
          description:
            cause instanceof Error ? cause.message : "The command was not acknowledged.",
          variant: "error",
        });
      } finally {
        setPendingControl(null);
      }
    },
    [session, switches, readings, dependentsOf, persist, push]
  );

  const addReading = useCallback(() => {
    const values = liveValuesRef.current;
    if (!values) return;
    const snapped: Record<string, number> = {};
    for (const measurand of experiment.measurands) {
      const value = values[measurand.key];
      if (typeof value === "number") {
        snapped[measurand.key] = Number(value.toFixed(measurand.precision));
      }
    }
    const reading: ExperimentReading = {
      timestamp: new Date().toISOString(),
      values: snapped,
    };
    setReadings((current) => {
      const next = [...current, reading];
      persist(switches, next);
      return next;
    });
  }, [experiment.measurands, switches, persist]);

  const deleteReading = useCallback(
    (index: number) => {
      setReadings((current) => {
        const next = current.filter((_, i) => i !== index);
        persist(switches, next);
        return next;
      });
    },
    [switches, persist]
  );

  const endExperiment = useCallback(async () => {
    setEnding(true);
    try {
      await sendExperimentCommand(session, "STOP");
    } catch {
      // The session still ends; the mock device is torn down by stopExperiment.
    }
    try {
      await mqttClient.publishCommand({
        sessionId: session.id,
        laboratoryId: session.laboratoryId,
        command: "STOP",
        issuedAt: new Date().toISOString(),
      });
    } catch {
      // ignore — mock teardown only
    }
    const ended = await stopExperiment(session, experiment, readings);
    push({
      title: "Experiment completed",
      description: "The laboratory setup has been released.",
      variant: "success",
    });
    router.replace(`/experiment-session/${ended.id}/results`);
  }, [session, experiment, readings, push, router]);

  return (
    <div className="min-h-dvh bg-slate-50/60">
      <AppHeader />
      <PageContainer className="py-6">
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 rounded-lg border border-slate-200 bg-white px-5 py-4">
          <div className="min-w-0">
            <h1 className="truncate text-lg font-bold tracking-tight text-slate-900">
              {experiment.name}
            </h1>
            <p className="mt-0.5 text-sm text-slate-500">
              {laboratory.name} · {laboratory.setupName}
              {student ? ` · ${student.name}` : ""}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
            <span className="font-mono text-xs text-slate-400">
              Session {session.id}
            </span>
            <SessionTimer startedAt={session.startedAt} />
            <ConnectionStatusPill quality={quality} />
            <Button
              variant="danger"
              size="sm"
              onClick={() => setEndOpen(true)}
              className="print-hide"
            >
              <OctagonX className="size-4" aria-hidden />
              End experiment
            </Button>
          </div>
        </div>

        <div className="mt-5">
          <LiveReadings
            measurands={experiment.measurands}
            values={liveValues}
            quality={quality}
          />
        </div>

        <div className="mt-5 grid items-start gap-5 lg:grid-cols-[340px_1fr]">
          <div className="space-y-3">
            {laboratory.liveHardware && (
              <div
                role="note"
                className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-xs leading-relaxed text-amber-900"
              >
                <span className="font-semibold">ESP32 LED test mode.</span>{" "}
                Only the Main Supply control sends ON/OFF to the ESP32 onboard LED. Other controls and the displayed readings remain simulated; no lab power circuit is being switched.
              </div>
            )}
            <ControlPanel
              controls={experiment.controls}
              switches={switches}
              pendingId={pendingControl}
              disabled={quality === "DISCONNECTED" || ending}
              onToggle={(control, next) => void toggle(control, next)}
              liveHardware={laboratory.liveHardware}
            />
          </div>
          <div className="space-y-5">
            <ReadingTable
              experiment={experiment}
              readings={readings}
              onAdd={addReading}
              onDelete={deleteReading}
              addDisabled={quality !== "LIVE" || ending}
              addDisabledReason={quality !== "LIVE" ? "Waiting for live data" : undefined}
            />
            <SessionCharts experiment={experiment} readings={readings} />
          </div>
        </div>
      </PageContainer>

      <Dialog
        open={endOpen}
        onClose={() => !ending && setEndOpen(false)}
        title="End experiment?"
        description="The machine will be shut down safely and the laboratory setup released for other students."
        closable={!ending}
        footer={
          <>
            <Button variant="secondary" size="sm" disabled={ending} onClick={() => setEndOpen(false)}>
              Cancel
            </Button>
            <Button variant="danger" size="sm" loading={ending} onClick={() => void endExperiment()}>
              End experiment
            </Button>
          </>
        }
      >
        <p className="text-sm text-slate-600">
          {readings.length > 0
            ? `${readings.length} recorded reading${readings.length === 1 ? "" : "s"} will be saved to your experiment history.`
            : "No readings have been recorded yet. You can still end the session, but the results will be empty."}
        </p>
      </Dialog>
    </div>
  );
}
