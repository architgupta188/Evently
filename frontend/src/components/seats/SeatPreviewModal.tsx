import { Compass, Eye, MapPin, Ruler, Sparkles, X } from "lucide-react";
import { useEffect, useState } from "react";
import { getSeatPreview } from "../../services/eventService";
import type { EventSeatsResponse, SeatItem, SeatPreviewData } from "../../types/domain";
import { formatCurrency } from "../../utils/format";
import { SeatMap3D } from "./SeatMap3D";

export function SeatPreviewModal({
  eventId,
  seatMap,
  seat,
  isSelected,
  onSelectSeat,
  onClose,
}: {
  eventId: string;
  seatMap: EventSeatsResponse;
  seat: SeatItem | null;
  isSelected: boolean;
  onSelectSeat: (seat: SeatItem) => void;
  onClose: () => void;
}) {
  const [preview, setPreview] = useState<SeatPreviewData | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!seat) {
      setPreview(null);
      return;
    }
    let active = true;
    setLoading(true);
    getSeatPreview(eventId, seat.id)
      .then((data) => {
        if (active) setPreview(data);
      })
      .catch(() => {
        if (active) {
          setPreview({
            seatId: seat.id,
            label: seat.label,
            section: seat.sectionName,
            zoneType: seat.zoneType,
            row: seat.rowLabel,
            seatNumber: String(seat.seatNumber),
            price: seat.price,
            status: seat.status,
            posX: seat.posX,
            posY: seat.posY,
            posZ: seat.posZ,
            stageDistance: seat.stageDistance ?? null,
            viewAngle: seat.viewAngle ?? null,
          });
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [eventId, seat]);

  if (!seat) return null;

  const displaySection = preview?.section ?? seat.sectionName;
  const displayRow = preview?.row ?? seat.rowLabel;
  const displaySeatNum = preview?.seatNumber ?? String(seat.seatNumber);
  const displayPrice = preview?.price ?? seat.price;
  const distanceMeters = preview?.stageDistance ?? seat.stageDistance ?? null;
  const viewAngle = preview?.viewAngle ?? seat.viewAngle ?? null;

  const isComedy = seatMap.layoutType === "comedy_club";
  const scaleFactor =
    seat.zoneType === "VIP" ? 1.08 : seat.zoneType === "Premium" ? 0.88 : 0.72;
  const panShift = Math.max(-55, Math.min(55, -(viewAngle ?? seat.posX * 4)));

  const svgFallbackPreview = (
    <div className="overflow-hidden rounded-2xl border border-[#D7C5A5] bg-[#2B1B10]">
      <svg viewBox="0 0 600 230" className="h-56 w-full" aria-hidden="true">
        <defs>
          <radialGradient id="seatViewSpot" cx="50%" cy="22%" r="68%">
            <stop
              offset="0%"
              stopColor={isComedy ? "#84592B" : "#9D9167"}
              stopOpacity="0.45"
            />
            <stop offset="55%" stopColor="#743014" stopOpacity="0.18" />
            <stop offset="100%" stopColor="#2B1B10" stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect width="600" height="230" fill="#2B1B10" />
        <rect width="600" height="230" fill="url(#seatViewSpot)" />
        <g
          transform={`translate(${300 + panShift} 118) scale(${scaleFactor}) translate(-300 -118)`}
        >
          <polygon
            points="145,74 455,74 490,150 110,150"
            fill="#E8D1A7"
            stroke="#743014"
            strokeWidth="2.5"
          />
          <line x1="170" y1="36" x2="430" y2="36" stroke="#9D9167" strokeWidth="4" />
          <circle cx="220" cy="36" r="5" fill="#743014" />
          <circle cx="300" cy="36" r="6" fill="#84592B" />
          <circle cx="380" cy="36" r="5" fill="#9D9167" />
          {isComedy ? (
            <g>
              <line x1="300" y1="80" x2="300" y2="124" stroke="#FFF9EF" strokeWidth="3" />
              <ellipse cx="300" cy="76" rx="5" ry="7" fill="#442D1C" />
            </g>
          ) : (
            <rect
              x="190"
              y="88"
              width="220"
              height="36"
              rx="4"
              fill="#F5EDDD"
              stroke="#9D9167"
            />
          )}
          <text
            x="300"
            y="142"
            textAnchor="middle"
            fill="#442D1C"
            fontSize="12"
            fontWeight="700"
            letterSpacing="3"
          >
            {seatMap.stageLabel}
          </text>
        </g>
      </svg>
    </div>
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="View from Seat"
    >
      <div className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-3xl border border-[#D7C5A5] bg-[#FFF9EF] p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-4 border-b border-[#D7C5A5] pb-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#9D9167]/20 text-[#9D9167]">
              <Eye className="h-5 w-5" />
            </span>
            <div>
              <h2 className="font-display text-lg font-extrabold text-[#442D1C]">
                View from Seat • <span className="text-[#743014]">{seat.label}</span>
              </h2>
              <p className="text-xs text-[#746347]">
                Approximate 3D geometry visualization from {seatMap.venueName} — not a real venue photograph.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close seat view preview"
            className="rounded-xl border border-[#D7C5A5] bg-[#E8D1A7] p-2 text-[#442D1C] hover:text-[#743014]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4">
          <SeatMap3D
            seatMap={seatMap}
            selectedIds={new Set([seat.id])}
            povSeat={seat}
            onToggleSeat={() => {}}
            onHoverSeat={() => {}}
            onFallbackTo2D={onClose}
            fallbackNode={svgFallbackPreview}
            canvasHeightClass="h-64 sm:h-72"
          />
        </div>

        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-xl border border-[#D7C5A5] bg-[#F5EDDD]/90 p-3">
            <span className="flex items-center gap-1 text-[11px] text-[#746347]">
              <Sparkles className="h-3 w-3 text-[#743014]" />
              Section
            </span>
            <p className="mt-0.5 font-display text-sm font-bold text-[#442D1C]">
              {displaySection}
            </p>
          </div>
          <div className="rounded-xl border border-[#D7C5A5] bg-[#F5EDDD]/90 p-3">
            <span className="flex items-center gap-1 text-[11px] text-[#746347]">
              <MapPin className="h-3 w-3 text-[#84592B]" />
              Position
            </span>
            <p className="mt-0.5 font-display text-sm font-bold text-[#442D1C]">
              Row {displayRow}, Seat {displaySeatNum}
            </p>
          </div>
          <div className="rounded-xl border border-[#D7C5A5] bg-[#F5EDDD]/90 p-3">
            <span className="flex items-center gap-1 text-[11px] text-[#746347]">
              <Ruler className="h-3 w-3 text-[#9D9167]" />
              Stage Distance
            </span>
            <p className="mt-0.5 font-display text-sm font-bold text-[#442D1C]">
              {loading
                ? "Calculating..."
                : distanceMeters !== null
                  ? `~${distanceMeters} m`
                  : "Not specified"}
            </p>
          </div>
          <div className="rounded-xl border border-[#D7C5A5] bg-[#F5EDDD]/90 p-3">
            <span className="flex items-center gap-1 text-[11px] text-[#746347]">
              <Compass className="h-3 w-3 text-emerald-700" />
              Sightline Angle
            </span>
            <p className="mt-0.5 font-display text-sm font-bold text-[#442D1C]">
              {viewAngle !== null ? `${viewAngle}°` : "Direct"}
            </p>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[#D7C5A5] pt-4">
          <div>
            <span className="block text-xs text-[#746347]">Seat ticket price</span>
            <span className="font-display text-xl font-extrabold text-[#442D1C]">
              {formatCurrency(displayPrice)}
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-[#D7C5A5] bg-[#E8D1A7] px-4 py-2.5 text-sm font-medium text-[#442D1C] transition hover:bg-[#D7C5A5]"
            >
              Return to Seat Map
            </button>
            <button
              type="button"
              disabled={seat.status !== "available"}
              onClick={() => {
                if (!isSelected && seat.status === "available") {
                  onSelectSeat(seat);
                }
                onClose();
              }}
              className="neon-gradient-btn rounded-xl px-5 py-2.5 text-sm font-bold text-white shadow-md shadow-[#743014]/20 transition disabled:opacity-50"
            >
              {seat.status !== "available"
                ? "Unavailable"
                : isSelected
                  ? "Selected"
                  : "Select This Seat"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export const SeatViewPreview = SeatPreviewModal;
