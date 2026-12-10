import { ArrowLeft, Calendar, MapPin, Tag } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ErrorState, LoadingState } from "../components/common/StatusStates";
import { AvailabilityLabel } from "../components/events/AvailabilityLabel";
import { EventPoster } from "../components/events/EventPoster";
import { SeatAvailabilityIndicator } from "../components/events/SeatAvailabilityIndicator";
import { getEventById, getEventSeats } from "../services/eventService";
import type { Event, EventSeatsResponse } from "../types/domain";
import { formatCurrency, formatEventDate, isEventStarted } from "../utils/format";

export function EventDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [event, setEvent] = useState<Event | null>(null);
  const [seatMap, setSeatMap] = useState<EventSeatsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    let active = true;
    setLoading(true);
    setError(null);

    Promise.all([getEventById(id), getEventSeats(id).catch(() => null)])
      .then(([data, seatsData]) => {
        if (active) {
          setEvent(data);
          setSeatMap(seatsData && seatsData.seats.length > 0 ? seatsData : null);
        }
      })
      .catch((err) => {
        if (active) {
          setError(err instanceof Error ? err.message : "Could not load event");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [id]);

  if (loading) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
        <LoadingState message="Loading event details..." />
      </div>
    );
  }

  if (error || !event) {
    return (
      <div className="mx-auto max-w-5xl space-y-4 px-4 py-10 sm:px-6">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#737373] hover:text-[#171717]"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to events
        </Link>
        <ErrorState message={error ?? "Event not found"} />
      </div>
    );
  }

  const started = isEventStarted(event.startsAt);
  const soldOut = event.availableSeats <= 0;
  const bookingDisabled = started || soldOut;

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <Link
        to="/"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-[#737373] transition hover:text-[#171717]"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to all events
      </Link>

      <div className="mt-6 overflow-hidden rounded-3xl border border-[#E7E5E4] bg-white shadow-xs lg:grid lg:grid-cols-5">
        <div className="lg:col-span-2">
          <EventPoster
            posterUrl={event.posterUrl}
            name={event.name}
            category={event.category}
            className="h-72 w-full lg:h-full lg:min-h-[380px]"
          />
        </div>

        <div className="flex flex-col justify-between p-6 sm:p-8 lg:col-span-3">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="rounded-full bg-orange-50 px-3 py-1 text-xs font-semibold text-[#EA580C]">
                {event.category}
              </span>
              <AvailabilityLabel
                availableSeats={event.availableSeats}
                startsAt={event.startsAt}
              />
            </div>

            <h1 className="mt-4 text-2xl font-bold tracking-tight text-[#171717] sm:text-3xl">
              {event.name}
            </h1>

            <dl className="mt-5 space-y-3 text-sm text-[#737373]">
              <div className="flex items-center gap-2.5">
                <MapPin className="h-4 w-4 shrink-0 text-[#F97316]" />
                <dd className="font-medium text-[#171717]">{event.venue}</dd>
              </div>
              <div className="flex items-center gap-2.5">
                <Calendar className="h-4 w-4 shrink-0 text-[#F97316]" />
                <dd>{formatEventDate(event.startsAt)}</dd>
              </div>
              <div className="flex items-center gap-2.5">
                <Tag className="h-4 w-4 shrink-0 text-[#F97316]" />
                <dd className="font-mono text-xs">Code: {event.eventCode}</dd>
              </div>
            </dl>

            {event.description ? (
              <p className="mt-6 border-t border-[#E7E5E4] pt-5 text-sm leading-relaxed text-[#737373]">
                {event.description}
              </p>
            ) : null}

            <div className="mt-5">
              <SeatAvailabilityIndicator
                availableSeats={seatMap?.availableSeats ?? event.availableSeats}
                totalSeats={seatMap?.totalSeats}
                sections={seatMap?.sections}
              />
            </div>
          </div>

          <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-[#E7E5E4] pt-6">
            <div>
              <span className="block text-xs font-medium text-[#737373]">
                {seatMap ? "Starting ticket price" : "Ticket price"}
              </span>
              <span className="text-2xl font-bold text-[#171717]">
                {formatCurrency(event.ticketPrice)}
              </span>
            </div>

            <button
              type="button"
              disabled={bookingDisabled}
              onClick={() => navigate(`/checkout/${event.id}`)}
              className="rounded-xl bg-[#F97316] px-6 py-3 text-sm font-semibold text-white shadow-xs transition hover:bg-[#EA580C] disabled:cursor-not-allowed disabled:bg-stone-200 disabled:text-stone-500"
            >
              {started
                ? "Event Started"
                : soldOut
                  ? "Sold Out"
                  : seatMap
                    ? "Select Seats & Book"
                    : "Book Tickets"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
