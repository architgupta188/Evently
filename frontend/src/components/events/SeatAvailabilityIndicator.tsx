import type { EventSectionAvailability } from "../../types/domain";
import { formatCurrency } from "../../utils/format";

export function SeatAvailabilityIndicator({
  availableSeats,
  totalSeats,
  sections,
}: {
  availableSeats: number;
  totalSeats?: number;
  sections?: EventSectionAvailability[];
}) {
  const effectiveTotal = totalSeats && totalSeats > 0 ? totalSeats : Math.max(availableSeats, 1);
  const ratio = Math.max(0, Math.min(1, availableSeats / effectiveTotal));
  const fillPercent = Math.round(ratio * 100);

  let statusLabel = "Seats available";
  let barColor = "bg-emerald-500";
  if (availableSeats <= 0) {
    statusLabel = "Sold out";
    barColor = "bg-red-500";
  } else if (ratio <= 0.2 || availableSeats <= 10) {
    statusLabel = "Filling fast";
    barColor = "bg-[#F97316]";
  }

  return (
    <div className="rounded-2xl border border-[#E7E5E4] bg-[#FAFAF9] p-4">
      <div className="flex items-center justify-between gap-2 text-xs font-semibold">
        <span className="text-[#171717]">{statusLabel}</span>
        <span className="text-[#737373]">
          {availableSeats}
          {totalSeats ? ` / ${totalSeats}` : ""} seats left
        </span>
      </div>

      <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-stone-200">
        <div
          className={`h-full rounded-full transition-all duration-300 ${barColor}`}
          style={{ width: `${availableSeats <= 0 ? 0 : Math.max(6, fillPercent)}%` }}
        />
      </div>

      {sections && sections.length > 0 ? (
        <div className="mt-3 flex flex-wrap gap-2">
          {sections.map((sec) => (
            <div
              key={sec.id}
              className="flex items-center gap-1.5 rounded-full border border-[#E7E5E4] bg-white px-2.5 py-1 text-xs"
            >
              <span
                className="h-2.5 w-2.5 rounded-full"
                style={{ backgroundColor: sec.colorHex }}
              />
              <span className="font-semibold text-[#171717]">{sec.name}</span>
              <span className="text-[#737373]">
                {formatCurrency(sec.minPrice)} ({sec.availableCount} left)
              </span>
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}
