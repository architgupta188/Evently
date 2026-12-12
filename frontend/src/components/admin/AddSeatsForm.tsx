import { useState, type FormEvent } from "react";
import type { Event } from "../../types/domain";

export function AddSeatsForm({
  event,
  submitting,
  onSubmit,
  onClose,
}: {
  event: Event | null;
  submitting: boolean;
  onSubmit: (eventId: string, seats: number) => Promise<void>;
  onClose: () => void;
}) {
  const [seatsInput, setSeatsInput] = useState("25");
  const [error, setError] = useState<string | null>(null);

  if (!event) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const numeric = Number(seatsInput);
    if (!Number.isInteger(numeric) || numeric < 1) {
      setError("Enter a whole number of at least 1 seat.");
      return;
    }
    setError(null);
    await onSubmit(event.id, numeric);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="add-seats-title"
        className="w-full max-w-md rounded-2xl border border-[#D7C5A5] bg-[#E8D1A7] p-6 text-[#442D1C] shadow-2xl"
      >
        <h2 id="add-seats-title" className="text-lg font-bold">
          Add Seats — {event.name}
        </h2>
        <p className="mt-1 text-sm text-[#746347]">
          Current available seats:{" "}
          <strong className="text-[#442D1C]">{event.availableSeats}</strong>
        </p>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label
              htmlFor="seats-to-add"
              className="block text-sm font-medium text-[#442D1C]"
            >
              Seats to add
            </label>
            <input
              id="seats-to-add"
              type="number"
              min="1"
              value={seatsInput}
              onChange={(e) => setSeatsInput(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-[#D7C5A5] bg-[#F5EDDD] px-3.5 py-2.5 text-sm text-[#442D1C] focus:border-[#743014] focus:outline-none"
            />
            {error ? <p className="mt-1.5 text-xs text-red-700">{error}</p> : null}
          </div>

          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="rounded-xl border border-[#D7C5A5] px-4 py-2 text-sm font-medium text-[#442D1C] hover:bg-[#E8D1A7]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-xl bg-[#743014] px-4 py-2 text-sm font-semibold text-white hover:bg-[#5B240D] disabled:opacity-60"
            >
              {submitting ? "Adding..." : "Confirm seats"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
