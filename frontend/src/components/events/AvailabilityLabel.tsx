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
      <span className="inline-flex shrink-0 items-center whitespace-nowrap rounded-full bg-stone-100 px-2.5 py-1 text-xs font-medium text-[#737373]">
        Event started
      </span>
    );
  }

  if (availableSeats <= 0) {
    return (
      <span className="inline-flex shrink-0 items-center whitespace-nowrap rounded-full bg-red-50 px-2.5 py-1 text-xs font-semibold text-red-700">
        Sold out
      </span>
    );
  }

  const lowStock = availableSeats <= 10;
  return (
    <span
      className={`inline-flex shrink-0 items-center whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${
        lowStock
          ? "bg-orange-50 text-[#EA580C]"
          : "bg-emerald-50 text-emerald-700"
      }`}
    >
      {availableSeats} seats left
    </span>
  );
}
