import { useState, type FormEvent } from "react";
import type { EventFormInput } from "../../services/adminService";
import type { Event } from "../../types/domain";

function toLocalDateTimeInput(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function EventForm({
  initialEvent,
  submitLabel,
  submitting,
  error,
  onSubmit,
}: {
  initialEvent?: Event;
  submitLabel: string;
  submitting: boolean;
  error: string | null;
  onSubmit: (data: EventFormInput) => Promise<void>;
}) {
  const [eventCode, setEventCode] = useState(initialEvent?.eventCode ?? "");
  const [name, setName] = useState(initialEvent?.name ?? "");
  const [venue, setVenue] = useState(initialEvent?.venue ?? "");
  const [category, setCategory] = useState(initialEvent?.category ?? "Concert");
  const [startsAtLocal, setStartsAtLocal] = useState(
    initialEvent ? toLocalDateTimeInput(initialEvent.startsAt) : ""
  );
  const [ticketPrice, setTicketPrice] = useState(
    initialEvent ? String(initialEvent.ticketPrice) : "999"
  );
  const [availableSeats, setAvailableSeats] = useState(
    initialEvent ? String(initialEvent.availableSeats) : "100"
  );
  const [description, setDescription] = useState(
    initialEvent?.description ?? ""
  );
  const [localError, setLocalError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLocalError(null);

    if (!startsAtLocal) {
      setLocalError("Start date and time is required.");
      return;
    }
    const parsedDate = new Date(startsAtLocal);
    if (Number.isNaN(parsedDate.getTime())) {
      setLocalError("Invalid start date and time.");
      return;
    }

    const priceNum = Number(ticketPrice);
    const seatsNum = Number(availableSeats);
    if (!Number.isFinite(priceNum) || priceNum < 0) {
      setLocalError("Ticket price must be zero or greater.");
      return;
    }
    if (!Number.isInteger(seatsNum) || seatsNum < 0) {
      setLocalError("Available seats must be a non-negative whole number.");
      return;
    }

    await onSubmit({
      eventCode: eventCode.trim(),
      name: name.trim(),
      venue: venue.trim(),
      category: category.trim() || "Concert",
      startsAt: parsedDate.toISOString(),
      ticketPrice: priceNum,
      availableSeats: seatsNum,
      description: description.trim() || undefined,
    });
  };

  const displayError = localError || error;

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-5 rounded-2xl border border-slate-800 bg-[#1E293B] p-6"
    >
      {displayError ? (
        <div
          role="alert"
          className="rounded-xl border border-red-800 bg-red-950/60 px-4 py-3 text-sm font-medium text-red-200"
        >
          {displayError}
        </div>
      ) : null}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="evt-code" className="block text-sm font-medium text-slate-200">
            Event code
          </label>
          <input
            id="evt-code"
            type="text"
            required
            value={eventCode}
            onChange={(e) => setEventCode(e.target.value)}
            placeholder="CONCERT-001"
            className="mt-1.5 w-full rounded-xl border border-slate-700 bg-[#0F172A] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-[#F97316] focus:outline-none"
          />
        </div>

        <div>
          <label htmlFor="evt-category" className="block text-sm font-medium text-slate-200">
            Category
          </label>
          <input
            id="evt-category"
            type="text"
            required
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            placeholder="Concert"
            className="mt-1.5 w-full rounded-xl border border-slate-700 bg-[#0F172A] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-[#F97316] focus:outline-none"
          />
        </div>
      </div>

      <div>
        <label htmlFor="evt-name" className="block text-sm font-medium text-slate-200">
          Event name
        </label>
        <input
          id="evt-name"
          type="text"
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Live Music Night"
          className="mt-1.5 w-full rounded-xl border border-slate-700 bg-[#0F172A] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-[#F97316] focus:outline-none"
        />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="evt-venue" className="block text-sm font-medium text-slate-200">
            Venue
          </label>
          <input
            id="evt-venue"
            type="text"
            required
            value={venue}
            onChange={(e) => setVenue(e.target.value)}
            placeholder="Jaipur Arena"
            className="mt-1.5 w-full rounded-xl border border-slate-700 bg-[#0F172A] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-[#F97316] focus:outline-none"
          />
        </div>

        <div>
          <label htmlFor="evt-starts" className="block text-sm font-medium text-slate-200">
            Start date & time
          </label>
          <input
            id="evt-starts"
            type="datetime-local"
            required
            value={startsAtLocal}
            onChange={(e) => setStartsAtLocal(e.target.value)}
            className="mt-1.5 w-full rounded-xl border border-slate-700 bg-[#0F172A] px-3.5 py-2.5 text-sm text-white focus:border-[#F97316] focus:outline-none"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="evt-price" className="block text-sm font-medium text-slate-200">
            Ticket price (₹)
          </label>
          <input
            id="evt-price"
            type="number"
            min="0"
            step="0.01"
            required
            value={ticketPrice}
            onChange={(e) => setTicketPrice(e.target.value)}
            className="mt-1.5 w-full rounded-xl border border-slate-700 bg-[#0F172A] px-3.5 py-2.5 text-sm text-white focus:border-[#F97316] focus:outline-none"
          />
        </div>

        <div>
          <label htmlFor="evt-seats" className="block text-sm font-medium text-slate-200">
            Available seats
          </label>
          <input
            id="evt-seats"
            type="number"
            min="0"
            step="1"
            required
            value={availableSeats}
            onChange={(e) => setAvailableSeats(e.target.value)}
            className="mt-1.5 w-full rounded-xl border border-slate-700 bg-[#0F172A] px-3.5 py-2.5 text-sm text-white focus:border-[#F97316] focus:outline-none"
          />
        </div>
      </div>

      <div>
        <label htmlFor="evt-desc" className="block text-sm font-medium text-slate-200">
          Description
        </label>
        <textarea
          id="evt-desc"
          rows={3}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Event details, lineup, doors open time..."
          className="mt-1.5 w-full rounded-xl border border-slate-700 bg-[#0F172A] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-[#F97316] focus:outline-none"
        />
      </div>

      <button
        type="submit"
        disabled={submitting}
        className="rounded-xl bg-[#F97316] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#EA580C] disabled:opacity-60"
      >
        {submitting ? "Saving..." : submitLabel}
      </button>
    </form>
  );
}
