import { ArrowRight, Calendar, MapPin, Ticket, Trash2 } from "lucide-react";
import { Link } from "react-router-dom";
import type { WaitlistEntryData } from "../../types/domain";
import { formatEventDate } from "../../utils/format";
import { WaitlistStatus } from "./WaitlistStatus";

export function WaitlistCard({
  entry,
  onCancel,
  cancelling = false,
}: {
  entry: WaitlistEntryData;
  onCancel?: (entryId: string) => void;
  cancelling?: boolean;
}) {
  const active = entry.status === "waiting" || entry.status === "notified";

  return (
    <div className="rounded-2xl border border-[#D7C5A5] bg-[#FFF9EF]/95 p-5 shadow-lg">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <Link
              to={`/events/${entry.eventId}`}
              className="font-display text-base font-bold text-[#442D1C] hover:text-[#743014]"
            >
              {entry.eventName}
            </Link>
            <span className="rounded-full border border-[#D7C5A5] bg-[#F5EDDD] px-2.5 py-0.5 text-[11px] font-semibold text-[#442D1C]">
              {entry.preferredSection} Section
            </span>
            <span className="inline-flex items-center gap-1 rounded-full border border-[#D7C5A5] bg-[#F5EDDD] px-2.5 py-0.5 text-[11px] font-semibold text-[#743014]">
              <Ticket className="h-3 w-3 text-[#743014]" />
              {entry.ticketQuantity}{" "}
              {entry.ticketQuantity === 1 ? "ticket" : "tickets"}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs text-[#746347]">
            <span className="inline-flex items-center gap-1">
              <Calendar className="h-3.5 w-3.5 text-[#84592B]" />
              {formatEventDate(entry.eventStartsAt)}
            </span>
            <span className="inline-flex items-center gap-1">
              <MapPin className="h-3.5 w-3.5 text-[#9D9167]" />
              {entry.venue}
            </span>
            <span className="text-[#746347]">Alerts for {entry.userEmail}</span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {entry.status === "notified" ? (
            <Link
              to={`/checkout/${entry.eventId}`}
              className="neon-gradient-btn inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold text-white shadow"
            >
              Confirm Booking
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          ) : null}

          {active && onCancel ? (
            <button
              type="button"
              disabled={cancelling}
              onClick={() => onCancel(entry.id)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#D7C5A5] bg-[#F5EDDD] px-3 py-2 text-xs font-medium text-[#442D1C] transition hover:border-red-500/60 hover:text-red-800 disabled:opacity-50"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Leave Waitlist
            </button>
          ) : null}
        </div>
      </div>

      <div className="mt-3 border-t border-[#D7C5A5] pt-3">
        <WaitlistStatus status={entry.status} expiresAt={entry.expiresAt} />
      </div>
    </div>
  );
}
