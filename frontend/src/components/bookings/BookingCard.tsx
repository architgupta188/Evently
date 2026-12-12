import { Calendar, MapPin, QrCode, Ticket } from "lucide-react";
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
  onViewTicket,
}: {
  booking: Booking;
  onRequestCancel: (booking: Booking) => void;
  onViewTicket?: (booking: Booking) => void;
}) {
  const started = booking.eventStartsAt
    ? isEventStarted(booking.eventStartsAt)
    : false;
  const canCancel = booking.status === "confirmed" && !started;

  return (
    <article className="rounded-2xl border border-[#D7C5A5] bg-[#FFF9EF]/95 p-5 shadow-lg transition hover:border-[#D7C5A5]">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2.5">
            <BookingStatusBadge status={booking.status} />
            <span className="font-mono text-xs text-[#746347]">
              ID: {booking.id}
            </span>
          </div>
          <h3 className="mt-2 font-display text-lg font-bold text-[#442D1C]">
            <Link
              to={`/events/${booking.eventId}`}
              className="transition hover:text-[#743014]"
            >
              {booking.eventName}
            </Link>
          </h3>
        </div>

        <div className="text-left sm:text-right">
          <span className="block text-xs text-[#746347]">Total price</span>
          <span className="font-display text-lg font-extrabold text-[#442D1C]">
            {formatCurrency(booking.totalPrice)}
          </span>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap gap-x-6 gap-y-2 border-t border-[#D7C5A5] pt-4 text-sm text-[#442D1C]">
        <span className="inline-flex items-center gap-1.5">
          <Ticket className="h-4 w-4 text-[#743014]" />
          {booking.seats && booking.seats.length > 0 ? (
            <>
              {booking.tickets} {booking.tickets === 1 ? "seat" : "seats"} reserved
            </>
          ) : (
            <>
              {booking.tickets} {booking.tickets === 1 ? "ticket" : "tickets"} ×{" "}
              {formatCurrency(booking.unitPriceAtBooking)}
            </>
          )}
        </span>
        {booking.venue ? (
          <span className="inline-flex items-center gap-1.5">
            <MapPin className="h-4 w-4 text-[#9D9167]" />
            {booking.venue}
          </span>
        ) : null}
        {booking.eventStartsAt ? (
          <span className="inline-flex items-center gap-1.5">
            <Calendar className="h-4 w-4 text-[#84592B]" />
            {formatEventDate(booking.eventStartsAt)}
          </span>
        ) : null}
      </div>

      {booking.seats && booking.seats.length > 0 ? (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {booking.seats.map((seat) => (
            <span
              key={seat.eventSeatId}
              className="rounded-lg border border-[#D7C5A5] bg-[#F5EDDD] px-2.5 py-0.5 text-xs font-medium text-[#442D1C]"
            >
              <span className="text-[#743014]">{seat.label}</span> •{" "}
              {seat.sectionName}
            </span>
          ))}
        </div>
      ) : null}

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <span className="text-xs text-[#746347]">
          Booked on {formatEventDate(booking.bookedAt)}
        </span>

        <div className="flex flex-wrap items-center gap-2">
          {onViewTicket ? (
            <button
              type="button"
              onClick={() => onViewTicket(booking)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#9D9167]/50 bg-[#9D9167]/15 px-3.5 py-2 text-sm font-medium text-[#442D1C] transition hover:bg-[#9D9167]/25"
            >
              <QrCode className="h-4 w-4" />
              View Digital Ticket
            </button>
          ) : null}

          <button
            type="button"
            onClick={() => onRequestCancel(booking)}
            disabled={!canCancel}
            className="rounded-xl border border-[#D7C5A5] bg-[#E8D1A7] px-4 py-2 text-sm font-medium text-[#442D1C] transition hover:border-red-400/50 hover:bg-red-50 hover:text-red-900 disabled:cursor-not-allowed disabled:opacity-45"
          >
            {booking.status === "cancelled"
              ? "Cancelled"
              : started
                ? "Event started"
                : "Cancel Booking"}
          </button>
        </div>
      </div>
    </article>
  );
}
