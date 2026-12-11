import { isEventStarted } from "../../utils/format";

export function AvailabilityLabel({
  availableSeats,
  startsAt,
}: {
  availableSeats: number;
  startsAt: string;
}) {
  if (isEventStarted(startsAt)) {
    return (
      <span className="inline-flex shrink-0 items-center whitespace-nowrap rounded-full border border-slate-700 bg-slate-800/80 px-2.5 py-1 text-xs font-medium text-slate-400">
        Event started
      </span>
    );
  }

  if (availableSeats <= 0) {
    return (
      <span className="inline-flex shrink-0 items-center whitespace-nowrap rounded-full border border-red-500/40 bg-red-500/15 px-2.5 py-1 text-xs font-semibold text-red-300">
        Sold out
      </span>
    );
  }

  const lowStock = availableSeats <= 10;
  return (
    <span
      className={`inline-flex shrink-0 items-center whitespace-nowrap rounded-full border px-2.5 py-1 text-xs font-semibold ${
        lowStock
          ? "border-[#FF6B00]/50 bg-[#FF6B00]/15 text-[#FDBA74]"
          : "border-emerald-500/40 bg-emerald-500/15 text-emerald-300"
      }`}
    >
      {availableSeats} seats left
    </span>
  );
}
