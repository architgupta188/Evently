import { Printer, Ticket } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import type { Booking } from "../../types/domain";
import { formatCurrency, formatEventDate } from "../../utils/format";
import { BookingStatusBadge } from "./BookingStatusBadge";

export function DigitalTicket({ booking }: { booking: Booking }) {
  const qrValue =
    booking.qrPayload ||
    `EVENTLY|booking:${booking.id}|event:${booking.eventCode ?? booking.eventId}|status:${booking.status}`;

  return (
    <div className="overflow-hidden rounded-3xl border border-[#E7E5E4] bg-white shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 bg-[#0F172A] px-6 py-4 text-white">
        <div className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#F97316] text-white">
            <Ticket className="h-4 w-4" />
          </span>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-orange-400">
              Evently Digital Ticket
            </p>
            <p className="text-sm font-bold text-white">{booking.eventName}</p>
          </div>
        </div>
        <BookingStatusBadge status={booking.status} />
      </div>

      <div className="grid grid-cols-1 gap-6 p-6 sm:grid-cols-3 sm:items-center">
        <div className="space-y-4 sm:col-span-2">
          <div className="rounded-xl border border-orange-200 bg-orange-50/70 p-3">
            <span className="block text-[11px] font-semibold uppercase tracking-wider text-[#EA580C]">
              Booking Reference ID
            </span>
            <p className="mt-0.5 break-all font-mono text-sm font-bold text-[#171717]">
              {booking.id}
            </p>
          </div>

          <dl className="grid grid-cols-2 gap-3 text-sm">
            {booking.venue ? (
              <div>
                <dt className="text-xs text-[#737373]">Venue</dt>
                <dd className="font-medium text-[#171717]">{booking.venue}</dd>
              </div>
            ) : null}
            {booking.eventStartsAt ? (
              <div>
                <dt className="text-xs text-[#737373]">Date & Time</dt>
                <dd className="font-medium text-[#171717]">
                  {formatEventDate(booking.eventStartsAt)}
                </dd>
              </div>
            ) : null}
            <div>
              <dt className="text-xs text-[#737373]">Tickets</dt>
              <dd className="font-semibold text-[#171717]">{booking.tickets}</dd>
            </div>
            <div>
              <dt className="text-xs text-[#737373]">Total Reserved</dt>
              <dd className="font-bold text-[#171717]">
                {formatCurrency(booking.totalPrice)}
              </dd>
            </div>
          </dl>

          {booking.seats && booking.seats.length > 0 ? (
            <div>
              <span className="block text-xs font-medium text-[#737373]">
                Reserved Seats
              </span>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {booking.seats.map((seat) => (
                  <span
                    key={seat.eventSeatId}
                    className="inline-flex items-center gap-1 rounded-lg border border-[#E7E5E4] bg-[#FAFAF9] px-2.5 py-1 text-xs font-semibold text-[#171717]"
                  >
                    <span>{seat.label}</span>
                    <span className="text-[#737373]">
                      • {seat.sectionName} ({formatCurrency(seat.price)})
                    </span>
                  </span>
                ))}
              </div>
            </div>
          ) : null}
        </div>

        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[#E7E5E4] bg-[#FAFAF9] p-4 text-center">
          <div aria-label="Digital ticket QR code" className="rounded-xl bg-white p-2.5 shadow-xs">
            <QRCodeSVG value={qrValue} size={132} level="M" />
          </div>
          <p className="mt-2.5 text-[11px] font-medium text-[#737373]">
            Scan at venue gate • Simulated ticket
          </p>
          <button
            type="button"
            onClick={() => window.print()}
            className="mt-3 inline-flex items-center gap-1.5 rounded-lg border border-[#E7E5E4] bg-white px-3 py-1.5 text-xs font-medium text-[#171717] transition hover:bg-stone-50"
          >
            <Printer className="h-3.5 w-3.5" />
            Print ticket
          </button>
        </div>
      </div>
    </div>
  );
}
