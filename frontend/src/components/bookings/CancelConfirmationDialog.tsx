import { AlertTriangle } from "lucide-react";
import type { Booking } from "../../types/domain";

export function CancelConfirmationDialog({
  booking,
  submitting,
  onConfirm,
  onClose,
}: {
  booking: Booking | null;
  submitting: boolean;
  onConfirm: () => void;
  onClose: () => void;
}) {
  if (!booking) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="cancel-dialog-title"
        className="w-full max-w-md rounded-2xl border border-[#E7E5E4] bg-white p-6 shadow-xl"
      >
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-orange-50 text-[#F97316]">
            <AlertTriangle className="h-5 w-5" />
          </div>
          <div>
            <h2
              id="cancel-dialog-title"
              className="text-lg font-bold text-[#171717]"
            >
              Cancel Booking
            </h2>
            <p className="mt-1 text-sm text-[#737373]">
              Are you sure you want to cancel your{" "}
              <strong className="font-semibold text-[#171717]">
                {booking.tickets} {booking.tickets === 1 ? "ticket" : "tickets"}
              </strong>{" "}
              for <strong className="font-semibold text-[#171717]">{booking.eventName}</strong>?
              Your seats will be returned to available inventory.
            </p>
          </div>
        </div>

        <div className="mt-6 flex justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="rounded-xl border border-[#E7E5E4] bg-white px-4 py-2 text-sm font-medium text-[#171717] transition hover:bg-stone-50"
          >
            Keep Booking
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={submitting}
            className="rounded-xl bg-[#F97316] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#EA580C] disabled:opacity-60"
          >
            {submitting ? "Cancelling..." : "Confirm Cancellation"}
          </button>
        </div>
      </div>
    </div>
  );
}
