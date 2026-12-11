import { motion } from "framer-motion";
import { Crown, Gem, Ticket } from "lucide-react";
import type { EventSectionAvailability } from "../../types/domain";
import { formatCurrency } from "../../utils/format";

function getTierIcon(zoneType: string) {
  const z = zoneType.toLowerCase();
  if (z === "vip") return Crown;
  if (z === "premium") return Gem;
  return Ticket;
}

export function SeatAvailabilityIndicator({
  availableSeats,
  totalSeats,
  sections,
}: {
  availableSeats: number;
  totalSeats?: number;
  sections?: EventSectionAvailability[];
}) {
  const effectiveTotal =
    totalSeats && totalSeats > 0 ? totalSeats : Math.max(availableSeats, 1);
  const ratio = Math.max(0, Math.min(1, availableSeats / effectiveTotal));
  const fillPercent = Math.round(ratio * 100);

  let statusLabel = "Seats available";
  let barClass = "bg-gradient-to-r from-emerald-400 to-teal-400";
  let statusBadgeClass = "text-emerald-300";

  if (availableSeats <= 0) {
    statusLabel = "Sold out";
    barClass = "bg-red-500";
    statusBadgeClass = "text-red-300";
  } else if (ratio <= 0.25 || availableSeats <= 10) {
    statusLabel = "Filling fast";
    barClass = "bg-gradient-to-r from-[#FF6B00] to-[#EC4899]";
    statusBadgeClass = "text-[#FDBA74]";
  }

  return (
    <div className="space-y-4 rounded-2xl border border-slate-700/70 bg-[#111827]/85 p-4 backdrop-blur">
      <div className="flex items-center justify-between gap-2 text-xs font-semibold">
        <span className={`inline-flex items-center gap-1.5 ${statusBadgeClass}`}>
          <span className="h-2 w-2 animate-pulse rounded-full bg-current" />
          {statusLabel}
        </span>
        <span className="text-slate-300">
          {availableSeats}
          {totalSeats ? ` / ${totalSeats}` : ""} seats left
        </span>
      </div>

      <div className="h-2 w-full overflow-hidden rounded-full bg-slate-800">
        <motion.div
          initial={{ width: 0 }}
          animate={{
            width: `${availableSeats <= 0 ? 0 : Math.max(6, fillPercent)}%`,
          }}
          transition={{ duration: 0.65, ease: "easeOut" }}
          className={`h-full rounded-full ${barClass}`}
        />
      </div>

      {sections && sections.length > 0 ? (
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
          {sections.map((sec) => {
            const Icon = getTierIcon(sec.zoneType);
            const tierPct =
              sec.totalCount > 0
                ? Math.round((sec.availableCount / sec.totalCount) * 100)
                : 0;
            return (
              <div
                key={sec.id}
                className="flex flex-col justify-between rounded-xl border border-slate-700/70 bg-[#0B0F1A]/80 p-3 transition hover:border-slate-500/80"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <span
                      className="flex h-6 w-6 items-center justify-center rounded-lg"
                      style={{
                        backgroundColor: `${sec.colorHex}22`,
                        color: sec.colorHex,
                      }}
                    >
                      <Icon className="h-3.5 w-3.5" />
                    </span>
                    <span className="font-display text-xs font-bold text-[#F8FAFC]">
                      {sec.name}
                    </span>
                  </div>
                  <span className="font-display text-xs font-extrabold text-[#F8FAFC]">
                    {formatCurrency(sec.minPrice)}
                  </span>
                </div>

                <div className="mt-2.5 space-y-1">
                  <div className="flex items-center justify-between text-[11px] text-slate-400">
                    <span>{sec.availableCount} left</span>
                    <span>{sec.totalCount} total</span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{
                        width: `${sec.availableCount <= 0 ? 0 : Math.max(8, tierPct)}%`,
                      }}
                      transition={{ duration: 0.55, ease: "easeOut" }}
                      className="h-full rounded-full"
                      style={{ backgroundColor: sec.colorHex }}
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}
