import { ArrowLeft, ArrowRight, Check } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { OrderSummary } from "../components/bookings/OrderSummary";
import { SimulatedCheckoutNotice } from "../components/bookings/SimulatedCheckoutNotice";
import { TicketQuantitySelector } from "../components/bookings/TicketQuantitySelector";
import { ErrorState, LoadingState } from "../components/common/StatusStates";
import { SeatMapContainer } from "../components/seats/SeatMapContainer";
import { useAuth } from "../context/AuthContext";
import { bookTickets } from "../services/bookingService";
import { getEventById, getEventSeats } from "../services/eventService";
import type { Event, EventSeatsResponse, SeatItem } from "../types/domain";
import { formatEventDate, isEventStarted } from "../utils/format";

export function CheckoutPage() {
  const { eventId } = useParams<{ eventId: string }>();
  const [searchParams] = useSearchParams();
  const { token } = useAuth();
  const navigate = useNavigate();

  const [event, setEvent] = useState<Event | null>(null);
  const [seatMap, setSeatMap] = useState<EventSeatsResponse | null>(null);
  const [selectedSeats, setSelectedSeats] = useState<SeatItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [quantityInput, setQuantityInput] = useState("1");
  const [validationError, setValidationError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const preselectedParam = searchParams.get("seats") ?? "";

  useEffect(() => {
    if (!eventId) return;
    let active = true;
    setLoading(true);
    setLoadError(null);
    setSelectedSeats([]);

    Promise.all([
      getEventById(eventId),
      getEventSeats(eventId).catch(() => null),
    ])
      .then(([eventData, seatData]) => {
        if (!active) return;
        setEvent(eventData);
        const validMap = seatData && seatData.seats.length > 0 ? seatData : null;
        setSeatMap(validMap);
        if (validMap && preselectedParam) {
          const requestedIds = new Set(preselectedParam.split(","));
          const matched = validMap.seats.filter(
            (s) => s.status === "available" && requestedIds.has(s.id)
          );
          if (matched.length > 0) {
            setSelectedSeats(matched);
          }
        }
      })
      .catch((err) => {
        if (active) {
          setLoadError(err instanceof Error ? err.message : "Failed to load event");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [eventId, preselectedParam]);

  if (loading) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
        <LoadingState message="Loading interactive auditorium & seat map..." />
      </div>
    );
  }

  if (loadError || !event) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
        <ErrorState message={loadError ?? "Event not found"} />
      </div>
    );
  }

  const hasSeatMap = Boolean(seatMap && seatMap.seats.length > 0);
  const parsedQty = Number(quantityInput);
  const started = isEventStarted(event.startsAt);
  const soldOut = event.availableSeats <= 0;

  const handleToggleSeat = (seat: SeatItem) => {
    if (seat.status !== "available") return;
    setValidationError(null);
    setSubmitError(null);
    setSelectedSeats((prev) =>
      prev.some((item) => item.id === seat.id)
        ? prev.filter((item) => item.id !== seat.id)
        : [...prev, seat]
    );
  };

  const handleSelectGroup = (group: SeatItem[]) => {
    setValidationError(null);
    setSubmitError(null);
    setSelectedSeats(group);
  };

  const validateQuantity = (raw: string): number | null => {
    if (!raw.trim()) {
      setValidationError("Please enter a ticket quantity.");
      return null;
    }
    const num = Number(raw);
    if (!Number.isInteger(num) || num < 1) {
      setValidationError("Ticket quantity must be a whole number of at least 1.");
      return null;
    }
    if (num > event.availableSeats) {
      setValidationError(
        `Ticket quantity cannot exceed ${event.availableSeats} available seats.`
      );
      return null;
    }
    setValidationError(null);
    return num;
  };

  const handleQuantityChange = (next: string) => {
    setQuantityInput(next);
    if (validationError) {
      validateQuantity(next);
    }
  };

  const handleConfirm = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitError(null);

    if (!token) return;
    if (started) {
      setSubmitError("This event has already started.");
      return;
    }

    let payload: number | { seatIds: string[] };
    if (hasSeatMap) {
      if (selectedSeats.length === 0) {
        setValidationError("Please select at least one available seat.");
        return;
      }
      setValidationError(null);
      payload = { seatIds: selectedSeats.map((s) => s.id) };
    } else {
      const validQty = validateQuantity(quantityInput);
      if (validQty === null) return;
      payload = validQty;
    }

    setSubmitting(true);
    try {
      const booking = await bookTickets(event.id, payload, token);
      navigate(`/booking/success/${booking.id}`, {
        replace: true,
        state: { booking },
      });
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : "Booking failed");
      if (hasSeatMap) {
        getEventSeats(event.id)
          .then((freshMap) => {
            setSeatMap(freshMap);
            const availableIds = new Set(
              freshMap.seats
                .filter((s) => s.status === "available")
                .map((s) => s.id)
            );
            setSelectedSeats((prev) => prev.filter((s) => availableIds.has(s.id)));
          })
          .catch(() => null);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const reviewReady = hasSeatMap ? selectedSeats.length > 0 : parsedQty > 0;

  return (
    <div
      className={`mx-auto px-4 py-8 sm:px-6 ${hasSeatMap ? "max-w-6xl" : "max-w-5xl"}`}
    >
      <div className="flex flex-wrap items-center justify-between gap-4">
        <Link
          to={`/events/${event.id}`}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-400 transition hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to event details
        </Link>

        {/* Reference-inspired 3-step Checkout Stepper */}
        <ol
          aria-label="Checkout progress"
          className="flex items-center gap-2 text-xs font-semibold sm:gap-4"
        >
          <li className="flex items-center gap-1.5 text-[#F8FAFC]">
            <span className="neon-gradient-btn flex h-5 w-5 items-center justify-center rounded-full text-[11px] text-white">
              {reviewReady ? <Check className="h-3 w-3" /> : "1"}
            </span>
            <span>Select Seats</span>
          </li>
          <span className="h-px w-6 bg-slate-700" aria-hidden="true" />
          <li
            className={`flex items-center gap-1.5 ${
              reviewReady ? "text-[#F8FAFC]" : "text-slate-500"
            }`}
          >
            <span
              className={`flex h-5 w-5 items-center justify-center rounded-full text-[11px] ${
                reviewReady
                  ? "bg-[#8B5CF6] text-white"
                  : "border border-slate-700 bg-[#1E293B] text-slate-400"
              }`}
            >
              2
            </span>
            <span>Review</span>
          </li>
          <span className="h-px w-6 bg-slate-700" aria-hidden="true" />
          <li className="flex items-center gap-1.5 text-slate-500">
            <span className="flex h-5 w-5 items-center justify-center rounded-full border border-slate-700 bg-[#1E293B] text-[11px] text-slate-400">
              3
            </span>
            <span>Confirm</span>
          </li>
        </ol>
      </div>

      <h1 className="mt-4 font-display text-2xl font-extrabold tracking-tight text-[#F8FAFC] sm:text-3xl">
        Complete your reservation
      </h1>
      <p className="mt-1 text-sm text-slate-400">
        {event.name} • {event.venue} • {formatEventDate(event.startsAt)}
      </p>

      <div
        className={`mt-6 grid grid-cols-1 gap-6 ${hasSeatMap ? "lg:grid-cols-12" : "lg:grid-cols-5"}`}
      >
        <form
          onSubmit={handleConfirm}
          className={`space-y-6 rounded-3xl border border-slate-700/70 bg-[#111827]/90 p-5 shadow-2xl backdrop-blur-xl sm:p-6 ${hasSeatMap ? "lg:col-span-8" : "lg:col-span-3"}`}
          noValidate
        >
          <SimulatedCheckoutNotice />

          {submitError ? <ErrorState message={submitError} /> : null}

          {hasSeatMap && seatMap ? (
            <div className="space-y-3">
              <SeatMapContainer
                seatMap={seatMap}
                selectedSeats={selectedSeats}
                onToggleSeat={handleToggleSeat}
                onSelectGroup={handleSelectGroup}
              />
              {validationError ? (
                <p className="text-xs font-medium text-red-400" role="alert">
                  {validationError}
                </p>
              ) : null}
            </div>
          ) : (
            <TicketQuantitySelector
              value={quantityInput}
              maxSeats={event.availableSeats}
              onChange={handleQuantityChange}
              error={validationError}
            />
          )}

          <button
            type="submit"
            disabled={submitting || started || soldOut}
            className="neon-gradient-btn flex w-full items-center justify-center gap-2 rounded-2xl px-6 py-3.5 text-sm font-bold text-white shadow-[0_0_26px_rgba(255,107,0,0.35)] transition hover:scale-[1.01] disabled:cursor-not-allowed disabled:bg-none disabled:bg-slate-800 disabled:text-slate-500 disabled:shadow-none"
          >
            {submitting ? "Confirming seats..." : "Confirm Booking"}
            {!submitting && !started && !soldOut ? (
              <ArrowRight className="h-4 w-4" />
            ) : null}
          </button>
        </form>

        <div className={hasSeatMap ? "lg:col-span-4" : "lg:col-span-2"}>
          <OrderSummary
            event={event}
            quantity={parsedQty}
            selectedSeats={hasSeatMap ? selectedSeats : undefined}
          />
        </div>
      </div>
    </div>
  );
}
