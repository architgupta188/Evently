import { useEffect, useState, type FormEvent } from "react";
import type { EventFormInput } from "../../services/adminService";
import { listVenues } from "../../services/eventService";
import type { Event, VenueTemplate } from "../../types/domain";

const CATEGORY_SUGGESTIONS = ["Live Concerts", "Stand-up Comedy"];

function pickDefaultVenueId(
  cat: string,
  venues: VenueTemplate[]
): string {
  if (venues.length === 0) return "";
  const isComedy = cat.toLowerCase().includes("comedy");
  const matched = venues.find((v) =>
    isComedy ? v.layoutType === "comedy_club" : v.layoutType === "arena"
  );
  return (matched ?? venues[0]).id;
}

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
  const [venues, setVenues] = useState<VenueTemplate[]>([]);
  const [venueId, setVenueId] = useState(initialEvent?.venueId ?? "");
  const [category, setCategory] = useState(
    initialEvent?.category ?? "Live Concerts"
  );
  const [startsAtLocal, setStartsAtLocal] = useState(
    initialEvent ? toLocalDateTimeInput(initialEvent.startsAt) : ""
  );
  const [ticketPrice, setTicketPrice] = useState(
    initialEvent ? String(initialEvent.ticketPrice) : "999"
  );
  const [availableSeats, setAvailableSeats] = useState(
    initialEvent ? String(initialEvent.availableSeats) : "100"
  );
  const [vipPrice, setVipPrice] = useState("");
  const [premiumPrice, setPremiumPrice] = useState("");
  const [generalPrice, setGeneralPrice] = useState("");
  const [description, setDescription] = useState(
    initialEvent?.description ?? ""
  );
  const [localError, setLocalError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    listVenues()
      .then((rows) => {
        if (!active || rows.length === 0) return;
        setVenues(rows);
        if (!initialEvent) {
          const defaultId = pickDefaultVenueId(category, rows);
          setVenueId((prev) => prev || defaultId);
          const matched = rows.find((r) => r.id === defaultId);
          if (matched) {
            setAvailableSeats(String(matched.totalSeats));
          }
        }
      })
      .catch(() => null);
    return () => {
      active = false;
    };
  }, []);

  const handleCategoryPick = (nextCategory: string) => {
    setCategory(nextCategory);
    if (!initialEvent && venues.length > 0) {
      const nextId = pickDefaultVenueId(nextCategory, venues);
      setVenueId(nextId);
      const matched = venues.find((v) => v.id === nextId);
      if (matched) {
        setAvailableSeats(String(matched.totalSeats));
      }
    }
  };

  const handleLayoutChange = (nextVenueId: string) => {
    setVenueId(nextVenueId);
    const matched = venues.find((v) => v.id === nextVenueId);
    if (matched && !initialEvent) {
      setAvailableSeats(String(matched.totalSeats));
      if (!venue.trim()) {
        setVenue(matched.name);
      }
    }
  };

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

    const zonePrices: Record<string, number> = {};
    if (venueId) {
      for (const [zone, raw] of [
        ["VIP", vipPrice],
        ["Premium", premiumPrice],
        ["General", generalPrice],
      ] as const) {
        const trimmed = raw.trim();
        if (trimmed) {
          const zVal = Number(trimmed);
          if (!Number.isFinite(zVal) || zVal < 0) {
            setLocalError(`${zone} price must be zero or greater.`);
            return;
          }
          zonePrices[zone] = zVal;
        }
      }
    }

    await onSubmit({
      eventCode: eventCode.trim(),
      name: name.trim(),
      venue: venue.trim(),
      venueId: venueId || null,
      category: category.trim() || "Live Concerts",
      startsAt: parsedDate.toISOString(),
      ticketPrice: priceNum,
      availableSeats: seatsNum,
      zonePrices: Object.keys(zonePrices).length > 0 ? zonePrices : undefined,
      description: description.trim() || undefined,
    });
  };

  const displayError = localError || error;

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-5 rounded-2xl border border-[#D7C5A5] bg-[#E8D1A7] p-6"
    >
      {displayError ? (
        <div
          role="alert"
          className="rounded-xl border border-red-800 bg-red-50 px-4 py-3 text-sm font-medium text-red-900"
        >
          {displayError}
        </div>
      ) : null}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="evt-code" className="block text-sm font-medium text-[#442D1C]">
            Event code
          </label>
          <input
            id="evt-code"
            type="text"
            required
            value={eventCode}
            onChange={(e) => setEventCode(e.target.value)}
            placeholder="CONCERT-001"
            className="mt-1.5 w-full rounded-xl border border-[#D7C5A5] bg-[#F5EDDD] px-3.5 py-2.5 text-sm text-[#442D1C] placeholder:text-[#746347] focus:border-[#743014] focus:outline-none"
          />
        </div>

        <div>
          <label htmlFor="evt-category" className="block text-sm font-medium text-[#442D1C]">
            Category
          </label>
          <input
            id="evt-category"
            type="text"
            list="evt-category-options"
            required
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            placeholder="Live Concerts"
            className="mt-1.5 w-full rounded-xl border border-[#D7C5A5] bg-[#F5EDDD] px-3.5 py-2.5 text-sm text-[#442D1C] placeholder:text-[#746347] focus:border-[#743014] focus:outline-none"
          />
          <datalist id="evt-category-options">
            {CATEGORY_SUGGESTIONS.map((item) => (
              <option key={item} value={item} />
            ))}
          </datalist>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            {CATEGORY_SUGGESTIONS.map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => handleCategoryPick(item)}
                className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium transition ${
                  category === item
                    ? "bg-[#743014] text-white"
                    : "border border-[#D7C5A5] bg-[#F5EDDD] text-[#442D1C] hover:border-[#84592B]"
                }`}
              >
                {item}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div>
        <label htmlFor="evt-name" className="block text-sm font-medium text-[#442D1C]">
          Event name
        </label>
        <input
          id="evt-name"
          type="text"
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Live Music Night"
          className="mt-1.5 w-full rounded-xl border border-[#D7C5A5] bg-[#F5EDDD] px-3.5 py-2.5 text-sm text-[#442D1C] placeholder:text-[#746347] focus:border-[#743014] focus:outline-none"
        />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="evt-venue" className="block text-sm font-medium text-[#442D1C]">
            Venue
          </label>
          <input
            id="evt-venue"
            type="text"
            required
            value={venue}
            onChange={(e) => setVenue(e.target.value)}
            placeholder="Jaipur Arena"
            className="mt-1.5 w-full rounded-xl border border-[#D7C5A5] bg-[#F5EDDD] px-3.5 py-2.5 text-sm text-[#442D1C] placeholder:text-[#746347] focus:border-[#743014] focus:outline-none"
          />
        </div>

        <div>
          <label htmlFor="evt-starts" className="block text-sm font-medium text-[#442D1C]">
            Start date & time
          </label>
          <input
            id="evt-starts"
            type="datetime-local"
            required
            value={startsAtLocal}
            onChange={(e) => setStartsAtLocal(e.target.value)}
            className="mt-1.5 w-full rounded-xl border border-[#D7C5A5] bg-[#F5EDDD] px-3.5 py-2.5 text-sm text-[#442D1C] focus:border-[#743014] focus:outline-none"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="evt-price" className="block text-sm font-medium text-[#442D1C]">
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
            className="mt-1.5 w-full rounded-xl border border-[#D7C5A5] bg-[#F5EDDD] px-3.5 py-2.5 text-sm text-[#442D1C] focus:border-[#743014] focus:outline-none"
          />
        </div>

        <div>
          <label htmlFor="evt-seats" className="block text-sm font-medium text-[#442D1C]">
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
            className="mt-1.5 w-full rounded-xl border border-[#D7C5A5] bg-[#F5EDDD] px-3.5 py-2.5 text-sm text-[#442D1C] focus:border-[#743014] focus:outline-none"
          />
        </div>
      </div>

      {venues.length > 0 ? (
        <div className="space-y-4 rounded-xl border border-[#D7C5A5] bg-[#F5EDDD]/70 p-4">
          <div>
            <label
              htmlFor="evt-seating-layout"
              className="block text-sm font-medium text-[#442D1C]"
            >
              Interactive seating layout
            </label>
            <select
              id="evt-seating-layout"
              value={venueId}
              onChange={(e) => handleLayoutChange(e.target.value)}
              disabled={Boolean(initialEvent)}
              className="mt-1.5 w-full rounded-xl border border-[#D7C5A5] bg-[#E8D1A7] px-3.5 py-2.5 text-sm text-[#442D1C] focus:border-[#743014] focus:outline-none disabled:opacity-60"
            >
              <option value="">General admission only (no seat map)</option>
              {venues.map((layout) => (
                <option key={layout.id} value={layout.id}>
                  {layout.name} ({layout.totalSeats} seats)
                </option>
              ))}
            </select>
          </div>

          {venueId && !initialEvent ? (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <label
                  htmlFor="evt-vip-price"
                  className="block text-xs font-medium text-[#442D1C]"
                >
                  VIP price override (₹)
                </label>
                <input
                  id="evt-vip-price"
                  type="number"
                  min="0"
                  step="1"
                  placeholder="2.0x base"
                  value={vipPrice}
                  onChange={(e) => setVipPrice(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[#D7C5A5] bg-[#E8D1A7] px-3 py-2 text-xs text-[#442D1C] placeholder:text-[#746347] focus:border-[#743014] focus:outline-none"
                />
              </div>
              <div>
                <label
                  htmlFor="evt-premium-price"
                  className="block text-xs font-medium text-[#442D1C]"
                >
                  Premium price override (₹)
                </label>
                <input
                  id="evt-premium-price"
                  type="number"
                  min="0"
                  step="1"
                  placeholder="1.5x base"
                  value={premiumPrice}
                  onChange={(e) => setPremiumPrice(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[#D7C5A5] bg-[#E8D1A7] px-3 py-2 text-xs text-[#442D1C] placeholder:text-[#746347] focus:border-[#743014] focus:outline-none"
                />
              </div>
              <div>
                <label
                  htmlFor="evt-general-price"
                  className="block text-xs font-medium text-[#442D1C]"
                >
                  General price override (₹)
                </label>
                <input
                  id="evt-general-price"
                  type="number"
                  min="0"
                  step="1"
                  placeholder="1.0x base"
                  value={generalPrice}
                  onChange={(e) => setGeneralPrice(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[#D7C5A5] bg-[#E8D1A7] px-3 py-2 text-xs text-[#442D1C] placeholder:text-[#746347] focus:border-[#743014] focus:outline-none"
                />
              </div>
            </div>
          ) : null}
        </div>
      ) : null}

      <div>
        <label htmlFor="evt-desc" className="block text-sm font-medium text-[#442D1C]">
          Description
        </label>
        <textarea
          id="evt-desc"
          rows={3}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Event details, lineup, doors open time..."
          className="mt-1.5 w-full rounded-xl border border-[#D7C5A5] bg-[#F5EDDD] px-3.5 py-2.5 text-sm text-[#442D1C] placeholder:text-[#746347] focus:border-[#743014] focus:outline-none"
        />
      </div>

      <button
        type="submit"
        disabled={submitting}
        className="rounded-xl bg-[#743014] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#5B240D] disabled:opacity-60"
      >
        {submitting ? "Saving..." : submitLabel}
      </button>
    </form>
  );
}
