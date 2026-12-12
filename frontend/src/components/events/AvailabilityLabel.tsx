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
      <span className="inline-flex shrink-0 items-center whitespace-nowrap rounded-full border border-[#D7C5A5] bg-[#E8D1A7]/80 px-2.5 py-1 text-xs font-medium text-[#746347]">
        Event started
      </span>
    );
  }

  if (availableSeats <= 0) {
    return (
      <span className="inline-flex shrink-0 items-center whitespace-nowrap rounded-full border border-red-500/40 bg-red-500/15 px-2.5 py-1 text-xs font-semibold text-red-800">
        Sold out
      </span>
    );
  }

  const lowStock = availableSeats <= 10;
  return (
    <span
      className={`inline-flex shrink-0 items-center whitespace-nowrap rounded-full border px-2.5 py-1 text-xs font-semibold ${
        lowStock
          ? "border-[#743014]/50 bg-[#743014]/15 text-[#743014]"
          : "border-emerald-500/40 bg-emerald-500/15 text-emerald-800"
      }`}
    >
      {availableSeats} seats left
    </span>
  );
}
