import { ArrowLeft } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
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
        if (active) {
          setEvent(eventData);
          setSeatMap(seatData && seatData.seats.length > 0 ? seatData : null);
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
  }, [eventId]);

  if (loading) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
        <LoadingState message="Preparing checkout..." />
      </div>
    );
  }

  if (loadError || !event) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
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

  return (
    <div className={`mx-auto px-4 py-8 sm:px-6 ${hasSeatMap ? "max-w-6xl" : "max-w-4xl"}`}>
      <Link
        to={`/events/${event.id}`}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-[#737373] hover:text-[#171717]"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to event details
      </Link>

      <h1 className="mt-4 text-2xl font-bold tracking-tight text-[#171717] sm:text-3xl">
        Complete your reservation
      </h1>
      <p className="mt-1 text-sm text-[#737373]">
        {event.name} • {event.venue} • {formatEventDate(event.startsAt)}
      </p>

      <div className={`mt-6 grid grid-cols-1 gap-6 ${hasSeatMap ? "lg:grid-cols-12" : "lg:grid-cols-5"}`}>
        <form
          onSubmit={handleConfirm}
          className={`space-y-6 rounded-2xl border border-[#E7E5E4] bg-white p-6 shadow-xs ${hasSeatMap ? "lg:col-span-8" : "lg:col-span-3"}`}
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
              />
              {validationError ? (
                <p className="text-xs font-medium text-red-600" role="alert">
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
            className="w-full rounded-xl bg-[#F97316] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#EA580C] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {submitting ? "Confirming seats..." : "Confirm Booking"}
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
