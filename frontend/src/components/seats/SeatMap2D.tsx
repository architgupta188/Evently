import { RotateCcw, ZoomIn, ZoomOut } from "lucide-react";
import { useRef, useState, type PointerEvent } from "react";
import type { EventSeatsResponse, SeatItem } from "../../types/domain";
import { formatCurrency } from "../../utils/format";

export function SeatMap2D({
  seatMap,
  selectedIds,
  previewSeat,
  onToggleSeat,
  onHoverSeat,
}: {
  seatMap: EventSeatsResponse;
  selectedIds: Set<string>;
  previewSeat?: SeatItem | null;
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

  const getSeatPct = (seat: SeatItem) => ({
    xPct: 12 + ((seat.posX - minX) / spanX) * 78,
    yPct: 26 + ((seat.posZ - minZ) / spanZ) * 66,
  });

  const focalSeat =
    previewSeat ??
    seats.find((s) => selectedIds.has(s.id)) ??
    null;

  const handleZoomIn = () =>
    setZoom((z) => Math.min(2.2, Number((z + 0.25).toFixed(2))));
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
      setPan({
        x: dragRef.current.originX + dx,
        y: dragRef.current.originY + dy,
      });
    }
  };

  const handlePointerUp = () => {
    dragRef.current.active = false;
  };

  const rayOrigin = focalSeat ? getSeatPct(focalSeat) : null;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-medium text-[#746347]">
          Tap or click seats to select • Selecting shows stage sightline direction
        </span>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleZoomOut}
            aria-label="Zoom out 2D map"
            className="rounded-lg border border-[#D7C5A5] bg-[#E8D1A7] p-1.5 text-[#442D1C] transition hover:border-[#84592B] hover:text-[#743014]"
          >
            <ZoomOut className="h-4 w-4" />
          </button>
          <span className="min-w-[3rem] text-center text-xs font-semibold tabular-nums text-[#442D1C]">
            {Math.round(zoom * 100)}%
          </span>
          <button
            type="button"
            onClick={handleZoomIn}
            aria-label="Zoom in 2D map"
            className="rounded-lg border border-[#D7C5A5] bg-[#E8D1A7] p-1.5 text-[#442D1C] transition hover:border-[#84592B] hover:text-[#743014]"
          >
            <ZoomIn className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={handleReset}
            aria-label="Reset 2D map view"
            className="rounded-lg border border-[#D7C5A5] bg-[#E8D1A7] p-1.5 text-[#746347] transition hover:border-[#84592B] hover:text-[#743014]"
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
        className={`relative overflow-hidden rounded-2xl border border-[#D7C5A5] bg-[#F5EDDD] p-3 select-none shadow-inner ${
          zoom > 1 ? "cursor-grab active:cursor-grabbing touch-none" : ""
        }`}
      >
        <div
          className="relative mx-auto aspect-[4/3] w-full origin-center transition-transform duration-200 ease-out sm:aspect-[16/11] sm:min-h-[360px]"
          style={{
            transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
          }}
        >
          {/* SVG Stage & Viewing Direction Backdrop */}
          <svg
            viewBox="0 0 800 550"
            preserveAspectRatio="none"
            className="pointer-events-none absolute inset-0 h-full w-full"
            aria-hidden="true"
          >
            <defs>
              <linearGradient id="stageNeonGlow" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#84592B" stopOpacity="0.9" />
                <stop offset="45%" stopColor="#743014" stopOpacity="0.45" />
                <stop offset="100%" stopColor="#9D9167" stopOpacity="0.1" />
              </linearGradient>
              <radialGradient id="auditoriumAmbience" cx="50%" cy="15%" r="80%">
                <stop offset="0%" stopColor="#743014" stopOpacity="0.18" />
                <stop offset="55%" stopColor="#9D9167" stopOpacity="0.08" />
                <stop offset="100%" stopColor="#F5EDDD" stopOpacity="0" />
              </radialGradient>
            </defs>

            <rect width="800" height="550" fill="url(#auditoriumAmbience)" />

            {/* Viewing Cone from Focal / Selected Seat towards Stage */}
            {rayOrigin ? (
              <g>
                <polygon
                  points={`${rayOrigin.xPct * 8},${rayOrigin.yPct * 5.5} 215,82 585,82`}
                  fill="#743014"
                  opacity="0.12"
                />
                <line
                  x1={rayOrigin.xPct * 8}
                  y1={rayOrigin.yPct * 5.5}
                  x2={400}
                  y2={74}
                  stroke="#743014"
                  strokeDasharray="6 4"
                  strokeWidth="2"
                  opacity="0.85"
                />
              </g>
            ) : null}

            {/* Curved Auditorium Stage */}
            <path
              d="M 165 24 Q 400 70 635 24 L 600 84 Q 400 116 200 84 Z"
              fill="url(#stageNeonGlow)"
              stroke="#743014"
              strokeWidth="2.5"
            />
            <text
              x="400"
              y="60"
              textAnchor="middle"
              fill="#442D1C"
              fontSize="15"
              fontWeight="800"
              letterSpacing="5"
            >
              {seatMap.stageLabel}
            </text>

            <path
              d="M 80 250 Q 400 285 720 250"
              fill="none"
              stroke="#D7C5A5"
              strokeDasharray="5 5"
              strokeWidth="1.2"
            />
            <path
              d="M 60 390 Q 400 425 740 390"
              fill="none"
              stroke="#D7C5A5"
              strokeDasharray="5 5"
              strokeWidth="1.2"
            />
            <text x="58" y="135" fill="#743014" fontSize="11" fontWeight="700" opacity="0.85">
              VIP
            </text>
            <text x="48" y="295" fill="#38BDF8" fontSize="11" fontWeight="700" opacity="0.85">
              PREMIUM
            </text>
            <text x="46" y="435" fill="#10B981" fontSize="11" fontWeight="700" opacity="0.85">
              GENERAL
            </text>

            <line
              x1="400"
              y1="108"
              x2="400"
              y2="530"
              stroke="#D7C5A5"
              strokeDasharray="6 6"
              strokeWidth="1.5"
            />
          </svg>

          {seats.map((seat) => {
            const { xPct, yPct } = getSeatPct(seat);
            const isBooked = seat.status === "booked";
            const isLockedOther = seat.status === "locked" && !seat.lockedByMe;
            const isDisabled = isBooked || isLockedOther;
            const isSelected = selectedIds.has(seat.id);
            const isPreviewed = previewSeat?.id === seat.id;

            const fillColor = isBooked
              ? "#E8D1A7"
              : isLockedOther
                ? "#E8D1A7"
                : isSelected
                  ? "#743014"
                  : "#FFF9EF";
            const strokeColor = isBooked
              ? "#9D9167"
              : isLockedOther
                ? "#84592B"
                : isSelected || isPreviewed
                  ? "#442D1C"
                  : seat.colorHex;

            const statusText = isLockedOther
              ? "locked by another user"
              : seat.status === "locked" && seat.lockedByMe
                ? "reserved by you"
                : seat.status;

            return (
              <button
                key={seat.id}
                type="button"
                disabled={isDisabled}
                aria-pressed={isSelected}
                aria-label={`${seat.label} • ${seat.sectionName} • ${formatCurrency(seat.price)} • ${statusText}`}
                onMouseEnter={() => onHoverSeat(seat)}
                onMouseLeave={() => onHoverSeat(null)}
                onFocus={() => onHoverSeat(seat)}
                onBlur={() => onHoverSeat(null)}
                onClick={() => {
                  if (!dragRef.current.moved && !isDisabled) {
                    onToggleSeat(seat);
                  }
                }}
                style={{ left: `${xPct}%`, top: `${yPct}%` }}
                className={`group absolute -translate-x-1/2 -translate-y-1/2 rounded-md p-0.5 transition duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#743014] ${
                  isDisabled
                    ? "cursor-not-allowed opacity-50"
                    : isSelected || isPreviewed
                      ? "z-10 scale-125 drop-shadow-[0_2px_6px_rgba(116,48,20,0.55)]"
                      : "hover:z-10 hover:scale-125"
                }`}
              >
                <svg
                  width="26"
                  height="26"
                  viewBox="0 0 26 26"
                  className="h-5 w-5 sm:h-6 sm:w-6"
                  aria-hidden="true"
                >
                  <rect
                    x="3"
                    y="3"
                    width="20"
                    height="15"
                    rx="5"
                    fill={fillColor}
                    stroke={strokeColor}
                    strokeWidth="2"
                  />
                  <rect
                    x="5"
                    y="19"
                    width="16"
                    height="4"
                    rx="2"
                    fill={strokeColor}
                  />
                  <text
                    x="13"
                    y="13.5"
                    textAnchor="middle"
                    fill={isSelected ? "#FFF9EF" : isDisabled ? "#746347" : "#442D1C"}
                    fontSize="8.5"
                    fontWeight="700"
                  >
                    {seat.seatNumber}
                  </text>
                </svg>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
