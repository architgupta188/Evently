import { CalendarPlus, Check, Copy, Download, Printer, Ticket } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { useRef, useState } from "react";
import type { Booking } from "../../types/domain";
import { formatCurrency, formatEventDate } from "../../utils/format";
import { downloadEventCalendarIcs } from "../../utils/recommendations";
import { BookingStatusBadge } from "./BookingStatusBadge";

export function DigitalTicket({ booking }: { booking: Booking }) {
  const qrWrapperRef = useRef<HTMLDivElement | null>(null);
  const [copiedId, setCopiedId] = useState(false);

  const qrValue =
    booking.qrPayload ||
    `EVENTLY|booking:${booking.id}|event:${booking.eventCode ?? booking.eventId}|status:${booking.status}`;

  const handleCopyId = async () => {
    try {
      await navigator.clipboard.writeText(booking.id);
      setCopiedId(true);
      window.setTimeout(() => setCopiedId(false), 1800);
    } catch {
      setCopiedId(true);
    }
  };

  const handleDownloadTicket = () => {
    const svg = qrWrapperRef.current?.querySelector("svg");
    if (!svg) return;
    const serializer = new XMLSerializer();
    const rawSvg = serializer.serializeToString(svg);
    const blob = new Blob([rawSvg], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `evently-ticket-${booking.id.slice(0, 8)}.svg`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="relative overflow-hidden rounded-3xl border border-slate-700/80 bg-[#0B0F1A] shadow-[0_0_50px_rgba(139,92,246,0.18)]">
      {/* Perforated ticket notches */}
      <span
        aria-hidden="true"
        className="absolute -left-3 top-1/2 hidden h-6 w-6 -translate-y-1/2 rounded-full border border-slate-700 bg-[#0B0F1A] sm:block"
      />
      <span
        aria-hidden="true"
        className="absolute -right-3 top-1/2 hidden h-6 w-6 -translate-y-1/2 rounded-full border border-slate-700 bg-[#0B0F1A] sm:block"
      />

      <div className="flex flex-wrap items-center justify-between gap-3 bg-gradient-to-r from-[#1E293B] via-[#1E1B4B] to-[#111827] px-6 py-4 text-[#F8FAFC] border-b border-slate-700/70">
        <div className="flex items-center gap-2.5">
          <span className="neon-gradient-btn flex h-9 w-9 items-center justify-center rounded-xl text-white shadow">
            <Ticket className="h-4 w-4" />
          </span>
          <div>
            <p className="text-[11px] font-bold uppercase tracking-widest text-[#FF6B00]">
              Evently Digital Ticket
            </p>
            <p className="font-display text-base font-extrabold text-[#F8FAFC]">
              {booking.eventName}
            </p>
          </div>
        </div>
        <BookingStatusBadge status={booking.status} />
      </div>

      <div className="grid grid-cols-1 gap-6 p-6 sm:grid-cols-3 sm:items-center">
        <div className="space-y-4 sm:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#FF6B00]/35 bg-[#FF6B00]/10 p-3">
            <div className="min-w-0">
              <span className="block text-[10px] font-bold uppercase tracking-wider text-[#FF6B00]">
                Booking Reference ID
              </span>
              <p className="mt-0.5 break-all font-mono text-sm font-bold text-[#F8FAFC]">
                {booking.id}
              </p>
            </div>
            <button
              type="button"
              onClick={handleCopyId}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-[#0B0F1A] px-2.5 py-1 text-[11px] font-medium text-slate-300 hover:text-white"
            >
              {copiedId ? (
                <>
                  <Check className="h-3 w-3 text-emerald-400" />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="h-3 w-3" />
                  Copy
                </>
              )}
            </button>
          </div>

          <dl className="grid grid-cols-2 gap-3 text-sm">
            {booking.venue ? (
              <div>
                <dt className="text-xs text-slate-400">Venue</dt>
                <dd className="font-medium text-[#F8FAFC]">{booking.venue}</dd>
              </div>
            ) : null}
            {booking.eventStartsAt ? (
              <div>
                <dt className="text-xs text-slate-400">Date &amp; Time</dt>
                <dd className="font-medium text-[#F8FAFC]">
                  {formatEventDate(booking.eventStartsAt)}
                </dd>
              </div>
            ) : null}
            <div>
              <dt className="text-xs text-slate-400">Tickets</dt>
              <dd className="font-semibold text-[#F8FAFC]">{booking.tickets}</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-400">Total Reserved</dt>
              <dd className="font-display font-bold text-[#FF6B00]">
                {formatCurrency(booking.totalPrice)}
              </dd>
            </div>
          </dl>

          {booking.seats && booking.seats.length > 0 ? (
            <div>
              <span className="block text-xs font-medium text-slate-400">
                Reserved Seats
              </span>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {booking.seats.map((seat) => (
                  <span
                    key={seat.eventSeatId}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-[#1E293B] px-2.5 py-1 text-xs font-semibold text-[#F8FAFC]"
                  >
                    <span className="text-[#FF6B00]">{seat.label}</span>
                    <span className="text-slate-300">
                      • {seat.sectionName} ({formatCurrency(seat.price)})
                    </span>
                  </span>
                ))}
              </div>
            </div>
          ) : null}

          {booking.eventStartsAt ? (
            <button
              type="button"
              onClick={() =>
                downloadEventCalendarIcs({
                  id: booking.eventId,
                  name: booking.eventName,
                  venue: booking.venue ?? "Evently Venue",
                  startsAt: booking.eventStartsAt!,
                })
              }
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-[#1E293B] px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:border-[#8B5CF6]/60 hover:text-white"
            >
              <CalendarPlus className="h-3.5 w-3.5 text-[#8B5CF6]" />
              Add Event to Calendar (.ics)
            </button>
          ) : null}
        </div>

        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-700 bg-[#111827] p-4 text-center">
          <div
            ref={qrWrapperRef}
            aria-label="Digital ticket QR code"
            className="rounded-xl bg-white p-2.5 shadow-lg"
          >
            <QRCodeSVG value={qrValue} size={132} level="M" />
          </div>
          <p className="mt-2.5 text-[11px] font-medium text-slate-400">
            Scan at venue gate • Simulated ticket
          </p>
          <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              onClick={handleDownloadTicket}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#FF6B00]/50 bg-[#FF6B00]/15 px-3 py-1.5 text-xs font-semibold text-[#FDBA74] transition hover:bg-[#FF6B00]/25"
            >
              <Download className="h-3.5 w-3.5" />
              Download QR
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-[#1E293B] px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:bg-slate-700"
            >
              <Printer className="h-3.5 w-3.5" />
              Print
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
