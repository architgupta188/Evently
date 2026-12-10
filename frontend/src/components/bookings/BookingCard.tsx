import { Calendar, MapPin, Ticket } from "lucide-react";
import { Link } from "react-router-dom";
import type { Booking } from "../../types/domain";
import {
  formatCurrency,
  formatEventDate,
  isEventStarted,
} from "../../utils/format";
import { BookingStatusBadge } from "./BookingStatusBadge";

export function BookingCard({
  booking,
  onRequestCancel,
}: {
  booking: Booking;
  onRequestCancel: (booking: Booking) => void;
}) {
  const started = booking.eventStartsAt
    ? isEventStarted(booking.eventStartsAt)
    : false;
  const canCancel = booking.status === "confirmed" && !started;

  return (
    <article className="rounded-2xl border border-[#E7E5E4] bg-white p-5 shadow-xs transition hover:shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2.5">
            <BookingStatusBadge status={booking.status} />
            <span className="font-mono text-xs text-[#737373]">
              ID: {booking.id}
            </span>
          </div>
          <h3 className="mt-2 text-lg font-bold text-[#171717]">
            <Link
              to={`/events/${booking.eventId}`}
              className="hover:text-[#F97316]"
            >
              {booking.eventName}
            </Link>
          </h3>
        </div>

        <div className="text-left sm:text-right">
          <span className="block text-xs text-[#737373]">Total price</span>
          <span className="text-lg font-bold text-[#171717]">
            {formatCurrency(booking.totalPrice)}
          </span>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap gap-x-6 gap-y-2 border-t border-[#E7E5E4] pt-4 text-sm text-[#737373]">
        <span className="inline-flex items-center gap-1.5">
          <Ticket className="h-4 w-4 text-[#F97316]" />
          {booking.tickets} {booking.tickets === 1 ? "ticket" : "tickets"} ×{" "}
          {formatCurrency(booking.unitPriceAtBooking)}
        </span>
        {booking.venue ? (
          <span className="inline-flex items-center gap-1.5">
            <MapPin className="h-4 w-4 text-[#F97316]" />
            {booking.venue}
          </span>
        ) : null}
        {booking.eventStartsAt ? (
          <span className="inline-flex items-center gap-1.5">
            <Calendar className="h-4 w-4 text-[#F97316]" />
            {formatEventDate(booking.eventStartsAt)}
          </span>
        ) : null}
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <span className="text-xs text-[#737373]">
          Booked on {formatEventDate(booking.bookedAt)}
        </span>

        <button
          type="button"
          onClick={() => onRequestCancel(booking)}
          disabled={!canCancel}
          className="rounded-xl border border-[#E7E5E4] bg-white px-4 py-2 text-sm font-medium text-[#171717] transition hover:border-red-300 hover:bg-red-50 hover:text-red-700 disabled:cursor-not-allowed disabled:opacity-45"
        >
          {booking.status === "cancelled"
            ? "Cancelled"
            : started
              ? "Event started"
              : "Cancel Booking"}
        </button>
      </div>
    </article>
  );
}
