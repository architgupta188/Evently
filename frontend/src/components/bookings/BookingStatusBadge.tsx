import type { BookingStatus } from "../../types/domain";

export function BookingStatusBadge({ status }: { status: BookingStatus }) {
  const isConfirmed = status === "confirmed";
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold capitalize ${
        isConfirmed
          ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-300"
          : "border-slate-700 bg-slate-800 text-slate-400"
      }`}
    >
      {status}
    </span>
  );
}
