"use client";

import { Lock } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/cn";
import type { ControlSpec } from "@/types";

export function ControlPanel({
  controls,
  switches,
  pendingId,
  disabled,
  onToggle,
  liveHardware = false,
}: {
  controls: ControlSpec[];
  switches: Record<string, boolean>;
  pendingId: string | null;
  disabled: boolean;
  onToggle: (control: ControlSpec, next: boolean) => void;
  /** The session runs on the ESP32 test rig, where Main Supply drives the LED. */
  liveHardware?: boolean;
}) {
  const labelOf = (id: string) => controls.find((c) => c.id === id)?.label ?? id;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Control panel</CardTitle>
      </CardHeader>
      <CardContent className="p-0">
        <ul className="divide-y divide-slate-100">
          {controls.map((control) => {
            const on = switches[control.id] === true;
            const locked = control.interlock ? switches[control.interlock] !== true : false;
            const blocked = locked && !on;
            return (
              <li key={control.id} className="flex items-center justify-between gap-4 px-5 py-4">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-slate-900">{control.label}</p>
                  <p className="mt-0.5 text-xs leading-relaxed text-slate-500">
                    {liveHardware && control.id === "main_supply"
                      ? "ESP32 test mode: toggles the onboard LED only."
                      : control.description}
                  </p>
                  {blocked && control.interlock && (
                    <p className="mt-1 flex items-center gap-1 text-xs text-amber-600">
                      <Lock className="size-3" aria-hidden />
                      Requires {labelOf(control.interlock).toLowerCase()} first
                    </p>
                  )}
                </div>
                <div className="flex flex-col items-end gap-1">
                  <span
                    className={cn(
                      "font-mono text-[11px] font-semibold uppercase tracking-wider",
                      on ? "text-blue-700" : "text-slate-400"
                    )}
                  >
                    {on ? "On" : "Off"}
                  </span>
                  <Switch
                    checked={on}
                    label={control.label}
                    pending={pendingId === control.id}
                    disabled={disabled || blocked || (pendingId !== null && pendingId !== control.id)}
                    onChange={(next) => onToggle(control, next)}
                  />
                </div>
              </li>
            );
          })}
        </ul>
      </CardContent>
    </Card>
  );
}
