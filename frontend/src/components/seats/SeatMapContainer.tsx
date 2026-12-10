import { Box, Grid2x2, X } from "lucide-react";
import { useState } from "react";
import type { EventSeatsResponse, SeatItem } from "../../types/domain";
import { formatCurrency } from "../../utils/format";
import { SeatAvailabilityIndicator } from "../events/SeatAvailabilityIndicator";
import { SeatMap2D } from "./SeatMap2D";
import { SeatMap3D } from "./SeatMap3D";

export function SeatMapContainer({
  seatMap,
  selectedSeats,
  onToggleSeat,
}: {
  seatMap: EventSeatsResponse;
  selectedSeats: SeatItem[];
  onToggleSeat: (seat: SeatItem) => void;
}) {
  const [viewMode, setViewMode] = useState<"2d" | "3d">("2d");
  const [hoveredSeat, setHoveredSeat] = useState<SeatItem | null>(null);

  const selectedIds = new Set(selectedSeats.map((s) => s.id));
  const totalSelectedPrice = selectedSeats.reduce((sum, s) => sum + s.price, 0);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-[#171717]">Select your seats</h2>
          <p className="text-xs text-[#737373]">
            {seatMap.venueName} • Prices vary by VIP, Premium, and General zones
          </p>
        </div>

        <div
          className="inline-flex rounded-xl border border-[#E7E5E4] bg-[#FAFAF9] p-1"
          role="group"
          aria-label="Seat map view mode"
        >
          <button
            type="button"
            onClick={() => setViewMode("2d")}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
              viewMode === "2d"
                ? "bg-[#171717] text-white shadow-xs"
                : "text-[#737373] hover:text-[#171717]"
            }`}
          >
            <Grid2x2 className="h-3.5 w-3.5" />
            2D View
          </button>
          <button
            type="button"
            onClick={() => setViewMode("3d")}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
              viewMode === "3d"
                ? "bg-[#F97316] text-white shadow-xs"
                : "text-[#737373] hover:text-[#171717]"
            }`}
          >
            <Box className="h-3.5 w-3.5" />
            3D View
          </button>
        </div>
      </div>

      <SeatAvailabilityIndicator
        availableSeats={seatMap.availableSeats}
        totalSeats={seatMap.totalSeats}
        sections={seatMap.sections}
      />

      {/* Status Legend */}
      <div className="flex flex-wrap items-center gap-4 text-xs text-[#737373]">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-3 w-3 rounded border-2 border-emerald-500 bg-[#1E293B]" />
          Available (zone color rim)
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-3 w-3 rounded border border-white bg-[#F97316]" />
          Selected
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-3 w-3 rounded border border-slate-600 bg-[#334155] opacity-60" />
          Booked
        </span>
      </div>

      {viewMode === "2d" ? (
        <SeatMap2D
          seatMap={seatMap}
          selectedIds={selectedIds}
          onToggleSeat={onToggleSeat}
          onHoverSeat={setHoveredSeat}
        />
      ) : (
        <SeatMap3D
          seatMap={seatMap}
          selectedIds={selectedIds}
          onToggleSeat={onToggleSeat}
          onHoverSeat={setHoveredSeat}
          onFallbackTo2D={() => setViewMode("2d")}
        />
      )}

      {/* Hover Seat Inspector */}
      <div className="flex min-h-[46px] items-center justify-between rounded-xl border border-[#E7E5E4] bg-[#FAFAF9] px-4 py-2.5 text-xs">
        {hoveredSeat ? (
          <>
            <div>
              <span className="font-bold text-[#171717]">{hoveredSeat.label}</span>
              <span className="ml-2 text-[#737373]">
                Section: <strong className="text-[#171717]">{hoveredSeat.sectionName}</strong> • Row {hoveredSeat.rowLabel}, Seat {hoveredSeat.seatNumber}
              </span>
            </div>
            <span className="font-bold text-[#171717]">
              {formatCurrency(hoveredSeat.price)}
            </span>
          </>
        ) : (
          <span className="text-[#737373]">
            Hover or focus on any seat to inspect its number, section, and zone price.
          </span>
        )}
      </div>

      {/* Selected Seats Summary */}
      {selectedSeats.length > 0 ? (
        <div className="rounded-xl border border-orange-200 bg-orange-50/60 p-4">
          <div className="flex items-center justify-between text-xs font-semibold text-[#171717]">
            <span>Selected seats ({selectedSeats.length})</span>
            <span>{formatCurrency(totalSelectedPrice)}</span>
          </div>
          <div className="mt-2 flex flex-wrap gap-2">
            {selectedSeats.map((seat) => (
              <button
                key={seat.id}
                type="button"
                onClick={() => onToggleSeat(seat)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-orange-300 bg-white px-2.5 py-1 text-xs font-semibold text-[#171717] transition hover:bg-orange-100"
              >
                <span>
                  {seat.label} ({seat.sectionName}) — {formatCurrency(seat.price)}
                </span>
                <X className="h-3 w-3 text-[#737373]" />
              </button>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}
