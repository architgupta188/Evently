import type { BookingStatus } from "../../types/domain";

export function BookingStatusBadge({ status }: { status: BookingStatus }) {
  const isConfirmed = status === "confirmed";
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${
        isConfirmed
          ? "bg-emerald-50 text-emerald-700"
          : "bg-stone-100 text-[#737373]"
      }`}
    >
      {status}
    </span>
  );
}
