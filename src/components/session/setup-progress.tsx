"use client";

import { AlertTriangle, Check, Circle, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/cn";

export type SetupStepState = "pending" | "active" | "done";

export interface SetupStep {
  id: string;
  label: string;
  state: SetupStepState;
}

export function SetupProgress({
  steps,
  error,
  onRetry,
  onAbort,
  aborting,
}: {
  steps: SetupStep[];
  error: string | null;
  onRetry: () => void;
  onAbort: () => void;
  aborting: boolean;
}) {
  return (
    <div className="mx-auto w-full max-w-md">
      <div className="rounded-lg border border-slate-200 bg-white p-6">
        <h1 className="text-lg font-semibold text-slate-900">Preparing laboratory setup</h1>
        <p className="mt-1 text-sm text-slate-500">
          The controller is being configured for your experiment. This takes a few
          seconds.
        </p>

        <ol className="mt-6 space-y-3.5">
          {steps.map((step) => (
            <li key={step.id} className="flex items-center gap-3">
              {step.state === "done" && (
                <span className="flex size-5 items-center justify-center rounded-full bg-emerald-500">
                  <Check className="size-3 text-white" aria-hidden />
                </span>
              )}
              {step.state === "active" && (
                <Loader2 className="size-5 animate-spin text-blue-700" aria-hidden />
              )}
              {step.state === "pending" && (
                <Circle className="size-5 text-slate-300" aria-hidden />
              )}
              <span
                className={cn(
                  "text-sm",
                  step.state === "done" && "text-slate-700",
                  step.state === "active" && "font-medium text-slate-900",
                  step.state === "pending" && "text-slate-400"
                )}
              >
                {step.label}
              </span>
            </li>
          ))}
        </ol>

        {error && (
          <div className="mt-6 rounded-md border border-red-200 bg-red-50 p-4">
            <p className="flex items-center gap-2 text-sm font-semibold text-red-800">
              <AlertTriangle className="size-4" aria-hidden />
              Setup failed
            </p>
            <p className="mt-1 text-sm text-red-700">{error}</p>
            <div className="mt-3 flex gap-2">
              <Button size="sm" onClick={onRetry}>
                Retry setup
              </Button>
              <Button size="sm" variant="secondary" loading={aborting} onClick={onAbort}>
                Cancel and release setup
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
