export function SeatLegend() {
  return (
    <div
      className="flex flex-wrap items-center gap-4 text-xs text-slate-400"
      aria-label="Seat availability legend"
    >
      <span className="inline-flex items-center gap-1.5">
        <span className="h-3 w-3 rounded border-2 border-emerald-400 bg-[#111827]" />
        Available (zone rim)
      </span>
      <span className="inline-flex items-center gap-1.5">
        <span className="h-3 w-3 rounded border border-white bg-[#FF6B00]" />
        Selected / Locked by You
      </span>
      <span className="inline-flex items-center gap-1.5">
        <span className="h-3 w-3 rounded border border-[#A855F7] bg-[#3B0764]" />
        Held by Another User
      </span>
      <span className="inline-flex items-center gap-1.5">
        <span className="h-3 w-3 rounded border border-slate-600 bg-[#1E293B] opacity-60" />
        Booked
      </span>
    </div>
  );
}
