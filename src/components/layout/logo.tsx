import { cn } from "@/lib/cn";

export function LogoMark({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "flex size-8 items-center justify-center rounded-md bg-blue-700",
        className
      )}
      aria-hidden
    >
      <svg viewBox="0 0 32 32" className="size-5">
        <path
          d="M5 20h6l2.5-9 4 12 2.5-7h7"
          fill="none"
          stroke="#ffffff"
          strokeWidth="2.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </span>
  );
}

export function Wordmark() {
  return (
    <span className="flex items-center gap-2.5">
      <LogoMark />
      <span className="leading-tight">
        <span className="block text-sm font-semibold text-slate-900">Remote lab</span>
        <span className="block text-[11px] font-medium uppercase tracking-wider text-slate-400">
          Electrical machines
        </span>
      </span>
    </span>
  );
}
