import { Clock } from "lucide-react";
import { useEffect, useState } from "react";

function computeParts(startsAt: string) {
  const target = new Date(startsAt).getTime();
  if (Number.isNaN(target)) {
    return { valid: false, expired: false, days: 0, hours: 0, mins: 0, secs: 0 };
  }
  const diff = target - Date.now();
  if (diff <= 0) {
    return { valid: true, expired: true, days: 0, hours: 0, mins: 0, secs: 0 };
  }
  const totalSecs = Math.floor(diff / 1000);
  const days = Math.floor(totalSecs / 86400);
  const hours = Math.floor((totalSecs % 86400) / 3600);
  const mins = Math.floor((totalSecs % 3600) / 60);
  const secs = totalSecs % 60;
  return { valid: true, expired: false, days, hours, mins, secs };
}

export function EventCountdown({
  startsAt,
  variant = "pill",
}: {
  startsAt: string;
  variant?: "pill" | "blocks";
}) {
  const [parts, setParts] = useState(() => computeParts(startsAt));

  useEffect(() => {
    setParts(computeParts(startsAt));
    const intervalMs = variant === "blocks" ? 1000 : 60000;
    const timer = window.setInterval(() => {
      setParts(computeParts(startsAt));
    }, intervalMs);
    return () => window.clearInterval(timer);
  }, [startsAt, variant]);

  if (!parts.valid) return null;

  if (parts.expired) {
    return variant === "blocks" ? (
      <div className="inline-flex items-center gap-2 rounded-xl border border-[#D7C5A5] bg-[#E8D1A7]/70 px-3 py-1.5 text-xs font-medium text-[#746347]">
        <Clock className="h-3.5 w-3.5 text-[#746347]" />
        Event started
      </div>
    ) : null;
  }

  if (variant === "pill") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-[#D7C5A5] bg-[#FFF9EF]/90 px-2.5 py-0.5 text-[11px] font-medium text-[#442D1C]">
        <Clock className="h-3 w-3 text-[#84592B]" />
        {parts.days > 0
          ? `${parts.days}d ${parts.hours}h`
          : `${parts.hours}h ${parts.mins}m`}
      </span>
    );
  }

  const units = [
    { label: "Days", value: String(parts.days).padStart(2, "0") },
    { label: "Hrs", value: String(parts.hours).padStart(2, "0") },
    { label: "Min", value: String(parts.mins).padStart(2, "0") },
    { label: "Sec", value: String(parts.secs).padStart(2, "0") },
  ];

  return (
    <div
      className="flex flex-wrap items-center gap-2"
      aria-label="Event countdown"
    >
      {units.map((unit) => (
        <div
          key={unit.label}
          className="flex min-w-[3.25rem] flex-col items-center rounded-xl border border-[#D7C5A5] bg-[#F5EDDD]/90 px-2.5 py-1.5 shadow-inner"
        >
          <span className="font-display text-base font-bold tabular-nums text-[#442D1C]">
            {unit.value}
          </span>
          <span className="text-[10px] font-medium uppercase tracking-wider text-[#746347]">
            {unit.label}
          </span>
        </div>
      ))}
    </div>
  );
}
