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
    <div className="rounded-2xl border border-slate-700/75 bg-[#111827]/95 p-5 shadow-lg">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <Link
              to={`/events/${entry.eventId}`}
              className="font-display text-base font-bold text-[#F8FAFC] hover:text-[#FF6B00]"
            >
              {entry.eventName}
            </Link>
            <span className="rounded-full border border-slate-700 bg-[#0B0F1A] px-2.5 py-0.5 text-[11px] font-semibold text-slate-300">
              {entry.preferredSection} Section
            </span>
            <span className="inline-flex items-center gap-1 rounded-full border border-slate-700 bg-[#0B0F1A] px-2.5 py-0.5 text-[11px] font-semibold text-[#FDBA74]">
              <Ticket className="h-3 w-3 text-[#FF6B00]" />
              {entry.ticketQuantity}{" "}
              {entry.ticketQuantity === 1 ? "ticket" : "tickets"}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs text-slate-400">
            <span className="inline-flex items-center gap-1">
              <Calendar className="h-3.5 w-3.5 text-[#EC4899]" />
              {formatEventDate(entry.eventStartsAt)}
            </span>
            <span className="inline-flex items-center gap-1">
              <MapPin className="h-3.5 w-3.5 text-[#8B5CF6]" />
              {entry.venue}
            </span>
            <span className="text-slate-500">Alerts for {entry.userEmail}</span>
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
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-[#0B0F1A] px-3 py-2 text-xs font-medium text-slate-300 transition hover:border-red-500/60 hover:text-red-300 disabled:opacity-50"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Leave Waitlist
            </button>
          ) : null}
        </div>
      </div>

      <div className="mt-3 border-t border-slate-800/80 pt-3">
        <WaitlistStatus status={entry.status} expiresAt={entry.expiresAt} />
      </div>
    </div>
  );
}
