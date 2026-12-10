import type { ReactNode } from "react";

export function DashboardMetricCard({
  label,
  value,
  icon,
}: {
  label: string;
  value: number | string;
  icon: ReactNode;
}) {
  return (
    <div className="rounded-2xl border border-slate-800 bg-[#1E293B] p-5 shadow-xs">
      <div className="flex items-center justify-between">
        <span className="text-sm font-medium text-slate-400">{label}</span>
        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-orange-500/15 text-[#F97316]">
          {icon}
        </span>
      </div>
      <p className="mt-3 text-3xl font-bold tracking-tight text-white">{value}</p>
    </div>
  );
}
