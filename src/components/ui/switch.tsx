"use client";

import { Loader2 } from "lucide-react";
import { cn } from "@/lib/cn";

export function Switch({
  checked,
  onChange,
  disabled = false,
  pending = false,
  label,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  disabled?: boolean;
  pending?: boolean;
  label: string;
}) {
  return (
    <span className="inline-flex items-center gap-2">
      {pending && <Loader2 className="size-3.5 animate-spin text-slate-400" aria-hidden />}
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        disabled={disabled || pending}
        onClick={() => onChange(!checked)}
        className={cn(
          "relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors",
          "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700",
          checked ? "bg-blue-700" : "bg-slate-300",
          (disabled || pending) && "cursor-not-allowed opacity-50"
        )}
      >
        <span
          className={cn(
            "inline-block size-4.5 translate-x-1 rounded-full bg-white shadow-sm transition-transform",
            checked && "translate-x-5.5"
          )}
        />
      </button>
    </span>
  );
}
