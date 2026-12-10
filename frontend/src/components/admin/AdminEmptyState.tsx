import { CalendarPlus } from "lucide-react";
import { Link } from "react-router-dom";

export function AdminEmptyState() {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-700 bg-[#1E293B] px-6 py-14 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-orange-500/15 text-[#F97316]">
        <CalendarPlus className="h-6 w-6" />
      </div>
      <h2 className="mt-4 text-lg font-semibold text-white">No events created yet</h2>
      <p className="mt-1 max-w-md text-sm text-slate-400">
        Create your first concert or live event to open ticket reservations.
      </p>
      <Link
        to="/admin/events/new"
        className="mt-5 rounded-xl bg-[#F97316] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#EA580C]"
      >
        Create Event
      </Link>
    </div>
  );
}
