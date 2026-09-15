import type { MachineType } from "@/types";
import { cn } from "@/lib/cn";

/** Line-art glyphs per machine family — schematic style, not stock imagery. */
export function MachineGlyph({
  type,
  className,
}: {
  type: MachineType;
  className?: string;
}) {
  const common = {
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.6,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
  };
  return (
    <svg viewBox="0 0 64 48" className={cn("text-slate-400", className)} aria-hidden>
      {type === "DC machine" && (
        <g {...common}>
          <circle cx="28" cy="24" r="14" />
          <circle cx="28" cy="24" r="6" />
          <path d="M42 24h10M52 20v8" />
          <path d="M28 4v6M28 38v6" />
          <path d="M22 18l12 12M34 18L22 30" strokeWidth="1.2" />
        </g>
      )}
      {type === "Induction machine" && (
        <g {...common}>
          <circle cx="30" cy="24" r="15" />
          <circle cx="30" cy="24" r="8" />
          <path d="M30 9v4M30 35v4M15 24h4M41 24h4" strokeWidth="1.2" />
          <path d="M45 24h9M54 20v8" />
          <path d="M30 16v16M24.5 18.5v11M35.5 18.5v11" strokeWidth="1.1" />
        </g>
      )}
      {type === "Transformer" && (
        <g {...common}>
          <path d="M18 12c4 0 4 6 0 6s-4 6 0 6-4 6 0 6" />
          <path d="M46 12c-4 0-4 6 0 6s4 6 0 6 4 6 0 6" />
          <path d="M28 10v28M32 10v28" strokeWidth="1.3" />
          <path d="M8 15h10M8 33h10M46 15h10M46 33h10" strokeWidth="1.2" />
        </g>
      )}
    </svg>
  );
}
