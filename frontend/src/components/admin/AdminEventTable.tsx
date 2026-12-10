import { Pencil, Plus, Trash2 } from "lucide-react";
import { Link } from "react-router-dom";
import type { Event } from "../../types/domain";
import { formatCurrency, formatEventDate } from "../../utils/format";

export function AdminEventTable({
  events,
  onAddSeats,
  onRequestDelete,
}: {
  events: Event[];
  onAddSeats: (event: Event) => void;
  onRequestDelete: (event: Event) => void;
}) {
  return (
    <div className="overflow-hidden rounded-2xl border border-slate-800 bg-[#1E293B]">
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-slate-800 text-left text-sm">
          <thead className="bg-slate-900/70 text-xs font-semibold uppercase tracking-wider text-slate-400">
            <tr>
              <th className="px-4 py-3.5">Event</th>
              <th className="px-4 py-3.5">Venue</th>
              <th className="px-4 py-3.5">Date</th>
              <th className="px-4 py-3.5">Price</th>
              <th className="px-4 py-3.5">Seats</th>
              <th className="px-4 py-3.5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800">
            {events.map((event) => (
              <tr key={event.id} className="transition hover:bg-slate-800/40">
                <td className="px-4 py-4">
                  <p className="font-semibold text-white">{event.name}</p>
                  <p className="font-mono text-xs text-slate-400">
                    {event.eventCode} • {event.category}
                  </p>
                </td>
                <td className="px-4 py-4 text-slate-300">{event.venue}</td>
                <td className="px-4 py-4 text-slate-300">
                  {formatEventDate(event.startsAt)}
                </td>
                <td className="px-4 py-4 font-medium text-white">
                  {formatCurrency(event.ticketPrice)}
                </td>
                <td className="px-4 py-4">
                  <span className="inline-flex rounded-full bg-slate-900 px-2.5 py-0.5 font-semibold text-[#F97316]">
                    {event.availableSeats}
                  </span>
                </td>
                <td className="px-4 py-4">
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => onAddSeats(event)}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:border-[#F97316] hover:text-white"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Add seats
                    </button>
                    <Link
                      to={`/admin/events/${event.id}/edit`}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:border-slate-500 hover:text-white"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      Edit
                    </Link>
                    <button
                      type="button"
                      onClick={() => onRequestDelete(event)}
                      className="inline-flex items-center gap-1 rounded-lg border border-red-900/50 bg-red-950/40 px-2.5 py-1.5 text-xs font-medium text-red-300 hover:bg-red-900/60"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Delete
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
