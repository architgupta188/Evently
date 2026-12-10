import { Calendar, MapPin } from "lucide-react";
import { Link } from "react-router-dom";
import type { Event } from "../../types/domain";
import { formatCurrency, formatEventDate } from "../../utils/format";
import { AvailabilityLabel } from "./AvailabilityLabel";
import { EventPoster } from "./EventPoster";

export function EventCard({ event }: { event: Event }) {
  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-[#E7E5E4] bg-white shadow-xs transition duration-200 hover:-translate-y-0.5 hover:shadow-md">
      <Link to={`/events/${event.id}`} className="block overflow-hidden">
        <EventPoster
          posterUrl={event.posterUrl}
          name={event.name}
          className="h-48 w-full transition duration-300 group-hover:scale-[1.02]"
        />
      </Link>

      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="rounded-full bg-orange-50 px-2.5 py-0.5 text-xs font-semibold text-[#EA580C]">
              {event.category}
            </span>
            {event.venueId ? (
              <span className="rounded-full border border-[#E7E5E4] bg-[#FAFAF9] px-2 py-0.5 text-[11px] font-medium text-[#57534E]">
                2D/3D Seats
              </span>
            ) : null}
          </div>
          <AvailabilityLabel
            availableSeats={event.availableSeats}
            startsAt={event.startsAt}
          />
        </div>

        <h3 className="mt-3 text-lg font-bold tracking-tight text-[#171717]">
          <Link
            to={`/events/${event.id}`}
            className="hover:text-[#F97316] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F97316]"
          >
            {event.name}
          </Link>
        </h3>

        <dl className="mt-3 space-y-1.5 text-sm text-[#737373]">
          <div className="flex items-center gap-2">
            <MapPin className="h-4 w-4 shrink-0 text-[#F97316]" />
            <dd className="truncate">{event.venue}</dd>
          </div>
          <div className="flex items-center gap-2">
            <Calendar className="h-4 w-4 shrink-0 text-[#F97316]" />
            <dd>{formatEventDate(event.startsAt)}</dd>
          </div>
        </dl>

        <div className="mt-auto flex items-center justify-between border-t border-[#E7E5E4] pt-4 mt-5">
          <div>
            <span className="block text-xs text-[#737373]">Starting from</span>
            <span className="text-lg font-bold text-[#171717]">
              {formatCurrency(event.ticketPrice)}
            </span>
          </div>
          <Link
            to={`/events/${event.id}`}
            className="rounded-xl bg-[#F97316] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#EA580C] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F97316]"
          >
            View event
          </Link>
        </div>
      </div>
    </article>
  );
}
