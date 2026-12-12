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
    <div className="overflow-hidden rounded-2xl border border-[#D7C5A5] bg-[#E8D1A7]">
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-[#D7C5A5] text-left text-sm">
          <thead className="bg-[#E8D1A7]/70 text-xs font-semibold uppercase tracking-wider text-[#746347]">
            <tr>
              <th className="px-4 py-3.5">Event</th>
              <th className="px-4 py-3.5">Venue</th>
              <th className="px-4 py-3.5">Date</th>
              <th className="px-4 py-3.5">Price</th>
              <th className="px-4 py-3.5">Seats</th>
              <th className="px-4 py-3.5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#D7C5A5]">
            {events.map((event) => (
              <tr key={event.id} className="transition hover:bg-[#E8D1A7]/40">
                <td className="px-4 py-4">
                  <p className="font-semibold text-[#442D1C]">{event.name}</p>
                  <p className="font-mono text-xs text-[#746347]">
                    {event.eventCode} • {event.category}
                  </p>
                </td>
                <td className="px-4 py-4 text-[#442D1C]">{event.venue}</td>
                <td className="px-4 py-4 text-[#442D1C]">
                  {formatEventDate(event.startsAt)}
                </td>
                <td className="px-4 py-4 font-medium text-[#442D1C]">
                  {formatCurrency(event.ticketPrice)}
                </td>
                <td className="px-4 py-4">
                  <span className="inline-flex rounded-full bg-[#FFF9EF] px-2.5 py-0.5 font-semibold text-[#743014]">
                    {event.availableSeats}
                  </span>
                </td>
                <td className="px-4 py-4">
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => onAddSeats(event)}
                      className="inline-flex items-center gap-1 rounded-lg border border-[#D7C5A5] bg-[#FFF9EF] px-2.5 py-1.5 text-xs font-medium text-[#442D1C] hover:border-[#743014] hover:text-[#743014]"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Add seats
                    </button>
                    <Link
                      to={`/admin/events/${event.id}/edit`}
                      className="inline-flex items-center gap-1 rounded-lg border border-[#D7C5A5] bg-[#FFF9EF] px-2.5 py-1.5 text-xs font-medium text-[#442D1C] hover:border-[#84592B] hover:text-[#743014]"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      Edit
                    </Link>
                    <button
                      type="button"
                      onClick={() => onRequestDelete(event)}
                      className="inline-flex items-center gap-1 rounded-lg border border-red-900/50 bg-red-50 px-2.5 py-1.5 text-xs font-medium text-red-800 hover:bg-red-100"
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
