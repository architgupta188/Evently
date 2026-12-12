import { CalendarPlus } from "lucide-react";
import { Link } from "react-router-dom";

export function AdminEmptyState() {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[#D7C5A5] bg-[#E8D1A7] px-6 py-14 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-orange-500/15 text-[#743014]">
        <CalendarPlus className="h-6 w-6" />
      </div>
      <h2 className="mt-4 text-lg font-semibold text-[#442D1C]">No events created yet</h2>
      <p className="mt-1 max-w-md text-sm text-[#746347]">
        Create your first concert or live event to open ticket reservations.
      </p>
      <Link
        to="/admin/events/new"
        className="mt-5 rounded-xl bg-[#743014] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#5B240D]"
      >
        Create Event
      </Link>
    </div>
  );
}
