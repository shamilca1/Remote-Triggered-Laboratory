"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { MapPin, RefreshCw } from "lucide-react";
import { AvailabilityBadge } from "@/components/experiments/status-badge";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/components/ui/toast";
import { getLaboratoriesForExperiment } from "@/services/laboratoryService";
import { startExperimentSession } from "@/services/sessionService";
import { ApiError } from "@/services/api";
import type { Experiment, LaboratoryWithStatus } from "@/types";

export function LaboratorySelector({
  experiment,
  open,
  onClose,
}: {
  experiment: Experiment;
  open: boolean;
  onClose: () => void;
}) {
  const router = useRouter();
  const { push } = useToast();
  const [laboratories, setLaboratories] = useState<LaboratoryWithStatus[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [reservingId, setReservingId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLaboratories(null);
    setError(null);
    try {
      const results = await getLaboratoriesForExperiment(experiment.id);
      setLaboratories(results);
    } catch (cause) {
      // A 401 (expired login) is handled by the API helper, which redirects.
      if (cause instanceof ApiError && cause.status === 401) return;
      setError("Could not load laboratory status. Check your connection and retry.");
    }
  }, [experiment.id]);

  useEffect(() => {
    if (open) void load();
  }, [open, load]);

  const reserve = async (laboratoryId: string) => {
    setReservingId(laboratoryId);
    try {
      const session = await startExperimentSession(experiment.id, laboratoryId);
      push({ title: "Laboratory reserved", description: `Session ${session.id}`, variant: "success" });
      router.push(`/experiment-session/${session.id}`);
    } catch (cause) {
      const message =
        cause instanceof ApiError
          ? cause.message
          : "Could not reserve the laboratory. Try again.";
      push({ title: "Reservation failed", description: message, variant: "error" });
      setReservingId(null);
      void load();
    }
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="Select laboratory setup"
      description={`Setups that support ${experiment.name.toLowerCase()}. Availability is checked live.`}
      size="lg"
      closable={reservingId === null}
      footer={
        <>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => void load()}
            disabled={laboratories === null || reservingId !== null}
          >
            <RefreshCw className="size-4" aria-hidden />
            Refresh status
          </Button>
          <Button variant="secondary" size="sm" onClick={onClose} disabled={reservingId !== null}>
            Cancel
          </Button>
        </>
      }
    >
      {laboratories === null && !error && (
        <div className="space-y-3">
          <Skeleton className="h-20 w-full" />
          <Skeleton className="h-20 w-full" />
        </div>
      )}

      {error && (
        <div className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
          <Button variant="secondary" size="sm" className="ml-3" onClick={() => void load()}>
            Retry
          </Button>
        </div>
      )}

      {laboratories && (
        <ul className="space-y-3">
          {laboratories.map(({ laboratory, status }) => {
            const available = status.availability === "AVAILABLE";
            return (
              <li
                key={laboratory.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 p-4"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-semibold text-slate-900">{laboratory.name}</p>
                    <span className="font-mono text-xs text-slate-400">
                      {laboratory.labNumber}
                    </span>
                    {laboratory.liveHardware ? (
                      <span className="rounded border border-blue-200 bg-blue-50 px-1.5 py-0.5 text-[11px] font-medium text-blue-700">
                        Real ESP32
                      </span>
                    ) : (
                      <span className="rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-[11px] font-medium text-slate-500">
                        Simulated
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 text-sm text-slate-600">{laboratory.setupName}</p>
                  <p className="mt-1 flex items-center gap-1 text-xs text-slate-400">
                    <MapPin className="size-3" aria-hidden />
                    {laboratory.location} · Controller {laboratory.controllerId}
                  </p>
                </div>
                <div className="flex flex-col items-end gap-2 text-right">
                  <AvailabilityBadge availability={status.availability} />
                  {status.availability === "ENGAGED" && (
                    <p className="text-xs text-red-600">
                      {status.currentExperimentName
                        ? `Currently running: ${status.currentExperimentName}`
                        : "Currently being used"}
                    </p>
                  )}
                  {status.availability === "OFFLINE" && laboratory.liveHardware && (
                    <p className="text-xs text-slate-500">ESP32 not connected to the broker</p>
                  )}
                  {status.availability === "MAINTENANCE" && (
                    <p className="text-xs text-amber-600">Under scheduled maintenance</p>
                  )}
                  {available ? (
                    <Button
                      size="sm"
                      loading={reservingId === laboratory.id}
                      disabled={reservingId !== null && reservingId !== laboratory.id}
                      onClick={() => void reserve(laboratory.id)}
                    >
                      {reservingId === laboratory.id ? "Reserving..." : "Select"}
                    </Button>
                  ) : (
                    <Button size="sm" variant="secondary" disabled>
                      Unavailable
                    </Button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </Dialog>
  );
}
