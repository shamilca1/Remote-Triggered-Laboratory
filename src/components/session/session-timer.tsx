"use client";

import { useEffect, useState } from "react";
import { Clock } from "lucide-react";
import { formatElapsed } from "@/lib/format";

export function SessionTimer({ startedAt }: { startedAt: string }) {
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    const startMs = new Date(startedAt).getTime();
    const update = () => setElapsed((Date.now() - startMs) / 1000);
    update();
    const timer = setInterval(update, 1000);
    return () => clearInterval(timer);
  }, [startedAt]);

  return (
    <span className="inline-flex items-center gap-1.5 font-mono text-sm tabular-nums text-slate-700">
      <Clock className="size-4 text-slate-400" aria-hidden />
      {formatElapsed(elapsed)}
    </span>
  );
}
