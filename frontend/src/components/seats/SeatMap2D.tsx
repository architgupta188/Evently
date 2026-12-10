import { RotateCcw, ZoomIn, ZoomOut } from "lucide-react";
import { useRef, useState, type PointerEvent } from "react";
import type { EventSeatsResponse, SeatItem } from "../../types/domain";
import { formatCurrency } from "../../utils/format";

export function SeatMap2D({
  seatMap,
  selectedIds,
  onToggleSeat,
  onHoverSeat,
}: {
  seatMap: EventSeatsResponse;
  selectedIds: Set<string>;
  onToggleSeat: (seat: SeatItem) => void;
  onHoverSeat: (seat: SeatItem | null) => void;
}) {
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const dragRef = useRef<{
    active: boolean;
    startX: number;
    startY: number;
    originX: number;
    originY: number;
    moved: boolean;
  }>({
    active: false,
    startX: 0,
    startY: 0,
    originX: 0,
    originY: 0,
    moved: false,
  });

  const seats = seatMap.seats;
  const xs = seats.map((s) => s.posX);
  const zs = seats.map((s) => s.posZ);
  const minX = Math.min(...xs, -5);
  const maxX = Math.max(...xs, 5);
  const minZ = Math.min(...zs, -2);
  const maxZ = Math.max(...zs, 6);
  const spanX = Math.max(maxX - minX, 1);
  const spanZ = Math.max(maxZ - minZ, 1);

  const handleZoomIn = () => setZoom((z) => Math.min(2.2, Number((z + 0.25).toFixed(2))));
  const handleZoomOut = () => {
    setZoom((z) => {
      const next = Math.max(1, Number((z - 0.25).toFixed(2)));
      if (next === 1) setPan({ x: 0, y: 0 });
      return next;
    });
  };
  const handleReset = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  };

  const handlePointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (zoom <= 1) return;
    dragRef.current = {
      active: true,
      startX: e.clientX,
      startY: e.clientY,
      originX: pan.x,
      originY: pan.y,
      moved: false,
    };
  };

  const handlePointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current.active) return;
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    if (Math.abs(dx) > 4 || Math.abs(dy) > 4) {
      dragRef.current.moved = true;
      setPan({ x: dragRef.current.originX + dx, y: dragRef.current.originY + dy });
    }
  };

  const handlePointerUp = () => {
    dragRef.current.active = false;
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-medium text-[#737373]">
          Tap or click seats to select • Zoom to inspect rows
        </span>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleZoomOut}
            aria-label="Zoom out 2D map"
            className="rounded-lg border border-[#E7E5E4] bg-white p-1.5 text-[#171717] transition hover:bg-stone-50"
          >
            <ZoomOut className="h-4 w-4" />
          </button>
          <span className="min-w-[3rem] text-center text-xs font-semibold text-[#171717]">
            {Math.round(zoom * 100)}%
          </span>
          <button
            type="button"
            onClick={handleZoomIn}
            aria-label="Zoom in 2D map"
            className="rounded-lg border border-[#E7E5E4] bg-white p-1.5 text-[#171717] transition hover:bg-stone-50"
          >
            <ZoomIn className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={handleReset}
            aria-label="Reset 2D map view"
            className="rounded-lg border border-[#E7E5E4] bg-white p-1.5 text-[#737373] transition hover:text-[#171717]"
          >
            <RotateCcw className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        className={`relative overflow-hidden rounded-2xl border border-[#E7E5E4] bg-[#0F172A] p-3 select-none ${
          zoom > 1 ? "cursor-grab active:cursor-grabbing touch-none" : ""
        }`}
      >
        <div
          className="relative mx-auto aspect-[4/3] w-full origin-center transition-transform duration-200 ease-out sm:aspect-[16/11] sm:min-h-[340px]"
          style={{
            transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
          }}
        >
          {/* SVG Stage & Zone Arc Backdrop */}
          <svg
            viewBox="0 0 800 550"
            preserveAspectRatio="none"
            className="pointer-events-none absolute inset-0 h-full w-full"
            aria-hidden="true"
          >
            <defs>
              <linearGradient id="stageGlow" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#F97316" stopOpacity="0.85" />
                <stop offset="100%" stopColor="#F97316" stopOpacity="0.15" />
              </linearGradient>
            </defs>
            <path
              d="M 180 28 Q 400 72 620 28 L 590 78 Q 400 112 210 78 Z"
              fill="url(#stageGlow)"
              stroke="#F97316"
              strokeWidth="2"
            />
            <text
              x="400"
              y="62"
              textAnchor="middle"
              fill="#FFFFFF"
              fontSize="15"
              fontWeight="700"
              letterSpacing="4"
            >
              {seatMap.stageLabel}
            </text>
            <line
              x1="400"
              y1="105"
              x2="400"
              y2="525"
              stroke="#334155"
              strokeDasharray="6 6"
              strokeWidth="1.5"
            />
          </svg>

          {/* Accessible interactive SVG seat buttons */}
          {seats.map((seat) => {
            const xPct = 10 + ((seat.posX - minX) / spanX) * 80;
            const yPct = 26 + ((seat.posZ - minZ) / spanZ) * 66;
            const isBooked = seat.status === "booked";
            const isSelected = selectedIds.has(seat.id);

            const fillColor = isBooked
              ? "#334155"
              : isSelected
                ? "#F97316"
                : "#1E293B";
            const strokeColor = isBooked
              ? "#475569"
              : isSelected
                ? "#FFFFFF"
                : seat.colorHex;

            return (
              <button
                key={seat.id}
                type="button"
                disabled={isBooked}
                aria-pressed={isSelected}
                aria-label={`${seat.label} • ${seat.sectionName} • ${formatCurrency(seat.price)} • ${seat.status}`}
                onMouseEnter={() => onHoverSeat(seat)}
                onMouseLeave={() => onHoverSeat(null)}
                onFocus={() => onHoverSeat(seat)}
                onBlur={() => onHoverSeat(null)}
                onClick={() => {
                  if (!dragRef.current.moved && !isBooked) {
                    onToggleSeat(seat);
                  }
                }}
                style={{ left: `${xPct}%`, top: `${yPct}%` }}
                className={`group absolute -translate-x-1/2 -translate-y-1/2 rounded-md p-0.5 transition duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white ${
                  isBooked
                    ? "cursor-not-allowed opacity-55"
                    : isSelected
                      ? "z-10 scale-125 drop-shadow-[0_0_8px_rgba(249,115,22,0.8)]"
                      : "hover:z-10 hover:scale-125"
                }`}
              >
                <svg
                  width="24"
                  height="24"
                  viewBox="0 0 24 24"
                  className="h-4 w-4 sm:h-6 sm:w-6"
                  aria-hidden="true"
                >
                  <rect
                    x="3"
                    y="4"
                    width="18"
                    height="13"
                    rx="4"
                    fill={fillColor}
                    stroke={strokeColor}
                    strokeWidth="2"
                  />
                  <rect
                    x="5"
                    y="17"
                    width="14"
                    height="4"
                    rx="2"
                    fill={strokeColor}
                  />
                </svg>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
