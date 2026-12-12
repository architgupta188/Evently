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
    <div className="rounded-2xl border border-[#D7C5A5] bg-[#E8D1A7] p-5 shadow-xs">
      <div className="flex items-center justify-between">
        <span className="text-sm font-medium text-[#746347]">{label}</span>
        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-orange-500/15 text-[#743014]">
          {icon}
        </span>
      </div>
      <p className="mt-3 text-3xl font-bold tracking-tight text-[#442D1C]">{value}</p>
    </div>
  );
}
