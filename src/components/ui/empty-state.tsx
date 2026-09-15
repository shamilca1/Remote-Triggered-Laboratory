import type { LucideIcon } from "lucide-react";

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
}: {
  icon: LucideIcon;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 px-6 py-12 text-center">
      <div className="flex size-10 items-center justify-center rounded-md border border-slate-200 bg-slate-50">
        <Icon className="size-5 text-slate-400" aria-hidden />
      </div>
      <p className="mt-1 text-sm font-semibold text-slate-900">{title}</p>
      <p className="max-w-sm text-sm text-slate-500">{description}</p>
      {action && <div className="mt-3">{action}</div>}
    </div>
  );
}
