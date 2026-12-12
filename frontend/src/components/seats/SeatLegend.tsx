export function SeatLegend() {
  return (
    <div
      className="flex flex-wrap items-center gap-4 text-xs text-[#746347]"
      aria-label="Seat availability legend"
    >
      <span className="inline-flex items-center gap-1.5">
        <span className="h-3 w-3 rounded border-2 border-[#9D9167] bg-[#FFF9EF]" />
        Available (zone rim)
      </span>
      <span className="inline-flex items-center gap-1.5">
        <span className="h-3 w-3 rounded border border-[#442D1C] bg-[#743014]" />
        Selected / Locked by You
      </span>
      <span className="inline-flex items-center gap-1.5">
        <span className="h-3 w-3 rounded border border-[#84592B] bg-[#E8D1A7]" />
        Held by Another User
      </span>
      <span className="inline-flex items-center gap-1.5">
        <span className="h-3 w-3 rounded border border-[#D7C5A5] bg-[#E8D1A7] opacity-70" />
        Booked
      </span>
    </div>
  );
}
