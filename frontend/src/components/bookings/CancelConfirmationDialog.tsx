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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="cancel-dialog-title"
        className="w-full max-w-md rounded-2xl border border-slate-700 bg-[#111827] p-6 shadow-2xl"
      >
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#FF6B00]/15 text-[#FF6B00]">
            <AlertTriangle className="h-5 w-5" />
          </div>
          <div>
            <h2
              id="cancel-dialog-title"
              className="font-display text-lg font-bold text-[#F8FAFC]"
            >
              Cancel Booking
            </h2>
            <p className="mt-1 text-sm text-slate-300">
              Are you sure you want to cancel your{" "}
              <strong className="font-semibold text-[#F8FAFC]">
                {booking.tickets} {booking.tickets === 1 ? "ticket" : "tickets"}
              </strong>{" "}
              for <strong className="font-semibold text-[#F8FAFC]">{booking.eventName}</strong>?
              Your seats will be returned to available inventory.
            </p>
          </div>
        </div>

        <div className="mt-6 flex justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="rounded-xl border border-slate-700 bg-[#1E293B] px-4 py-2 text-sm font-medium text-slate-200 transition hover:bg-slate-700"
          >
            Keep Booking
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={submitting}
            className="neon-gradient-btn rounded-xl px-4 py-2 text-sm font-semibold text-white transition disabled:opacity-60"
          >
            {submitting ? "Cancelling..." : "Confirm Cancellation"}
          </button>
        </div>
      </div>
    </div>
  );
}
