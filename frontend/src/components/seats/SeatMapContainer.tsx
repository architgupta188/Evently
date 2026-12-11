import { Box, Check, Eye, Grid2x2, Share2, Users, X } from "lucide-react";
import { useState } from "react";
import type { EventSeatsResponse, SeatItem } from "../../types/domain";
import { formatCurrency } from "../../utils/format";
import { findAdjacentSeats } from "../../utils/recommendations";
import { SeatAvailabilityIndicator } from "../events/SeatAvailabilityIndicator";
import { SeatMap2D } from "./SeatMap2D";
import { SeatMap3D } from "./SeatMap3D";
import { SeatSightlinePreview } from "./SeatSightlinePreview";

export function SeatMapContainer({
  seatMap,
  selectedSeats,
  onToggleSeat,
  onSelectGroup,
}: {
  seatMap: EventSeatsResponse;
  selectedSeats: SeatItem[];
  onToggleSeat: (seat: SeatItem) => void;
  onSelectGroup?: (seats: SeatItem[]) => void;
}) {
  const [viewMode, setViewMode] = useState<"2d" | "3d">("2d");
  const [hoveredSeat, setHoveredSeat] = useState<SeatItem | null>(null);
  const [showSightline, setShowSightline] = useState(false);
  const [groupNotice, setGroupNotice] = useState<string | null>(null);
  const [copiedInvite, setCopiedInvite] = useState(false);

  const selectedIds = new Set(selectedSeats.map((s) => s.id));
  const totalSelectedPrice = selectedSeats.reduce((sum, s) => sum + s.price, 0);

  const handleGroupPick = (count: number) => {
    setGroupNotice(null);
    const group = findAdjacentSeats(seatMap.seats, count);
    if (!group) {
      setGroupNotice(
        `No ${count} adjacent available seats remain in one row — pick seats individually below.`
      );
      return;
    }
    if (onSelectGroup) {
      onSelectGroup(group);
    }
  };

  const handleShareGroup = async () => {
    try {
      const url = new URL(window.location.href);
      if (selectedSeats.length > 0) {
        url.searchParams.set(
          "seats",
          selectedSeats.map((s) => s.id).join(",")
        );
      }
      await navigator.clipboard.writeText(url.toString());
      setCopiedInvite(true);
      window.setTimeout(() => setCopiedInvite(false), 2000);
    } catch {
      setCopiedInvite(true);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-lg font-bold text-[#F8FAFC]">
            Select your seats
          </h2>
          <p className="text-xs text-slate-400">
            {seatMap.venueName} • Live VIP, Premium &amp; General inventory
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowSightline((prev) => !prev)}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
              showSightline
                ? "border-[#8B5CF6] bg-[#8B5CF6]/20 text-violet-200"
                : "border-slate-700 bg-[#1E293B] text-slate-300 hover:border-[#8B5CF6]/60 hover:text-white"
            }`}
          >
            <Eye className="h-3.5 w-3.5 text-[#8B5CF6]" />
            Stage View
          </button>

          <div
            className="inline-flex rounded-xl border border-slate-700 bg-[#0B0F1A] p-1"
            role="group"
            aria-label="Seat map view mode"
          >
            <button
              type="button"
              onClick={() => setViewMode("2d")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                viewMode === "2d"
                  ? "neon-gradient-btn text-white shadow"
                  : "text-slate-400 hover:text-white"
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
                  ? "neon-gradient-btn text-white shadow"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              <Box className="h-3.5 w-3.5" />
              3D View
            </button>
          </div>
        </div>
      </div>

      {/* Group Booking Helper Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-800 bg-[#0B0F1A]/80 px-3.5 py-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-300">
            <Users className="h-3.5 w-3.5 text-[#EC4899]" />
            Group booking:
          </span>
          {[2, 4].map((count) => (
            <button
              key={count}
              type="button"
              onClick={() => handleGroupPick(count)}
              className="rounded-lg border border-slate-700 bg-[#1E293B] px-2.5 py-1 text-xs font-semibold text-slate-200 transition hover:border-[#FF6B00]/60 hover:text-white"
            >
              {count} Together
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={handleShareGroup}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-[#1E293B] px-2.5 py-1 text-xs font-medium text-slate-300 transition hover:border-slate-500 hover:text-white"
        >
          {copiedInvite ? (
            <>
              <Check className="h-3.5 w-3.5 text-emerald-400" />
              Link copied
            </>
          ) : (
            <>
              <Share2 className="h-3.5 w-3.5" />
              Share Group Link
            </>
          )}
        </button>
      </div>

      {groupNotice ? (
        <p className="text-xs font-medium text-[#FDBA74]">{groupNotice}</p>
      ) : null}

      {showSightline ? (
        <SeatSightlinePreview
          stageLabel={seatMap.stageLabel}
          layoutType={seatMap.layoutType}
          sections={seatMap.sections}
          activeSeat={hoveredSeat ?? selectedSeats[0] ?? null}
          onClose={() => setShowSightline(false)}
        />
      ) : null}

      <SeatAvailabilityIndicator
        availableSeats={seatMap.availableSeats}
        totalSeats={seatMap.totalSeats}
        sections={seatMap.sections}
      />

      {/* Status Legend */}
      <div className="flex flex-wrap items-center gap-4 text-xs text-slate-400">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-3 w-3 rounded border-2 border-emerald-400 bg-[#111827]" />
          Available (zone color rim)
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-3 w-3 rounded border border-white bg-[#FF6B00]" />
          Selected
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-3 w-3 rounded border border-slate-600 bg-[#1E293B] opacity-60" />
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
      <div className="flex min-h-[46px] items-center justify-between rounded-xl border border-slate-700/80 bg-[#0B0F1A]/90 px-4 py-2.5 text-xs">
        {hoveredSeat ? (
          <>
            <div>
              <span className="font-bold text-[#FF6B00]">{hoveredSeat.label}</span>
              <span className="ml-2 text-slate-300">
                Section: <strong className="text-[#F8FAFC]">{hoveredSeat.sectionName}</strong> • Row {hoveredSeat.rowLabel}, Seat {hoveredSeat.seatNumber}
              </span>
            </div>
            <span className="font-display font-bold text-[#F8FAFC]">
              {formatCurrency(hoveredSeat.price)}
            </span>
          </>
        ) : (
          <span className="text-slate-400">
            Hover or focus on any seat to inspect its number, section, and zone price.
          </span>
        )}
      </div>

      {/* Selected Seats Summary */}
      {selectedSeats.length > 0 ? (
        <div className="rounded-xl border border-[#FF6B00]/40 bg-[#FF6B00]/10 p-4">
          <div className="flex items-center justify-between text-xs font-semibold text-[#F8FAFC]">
            <span>Selected seats ({selectedSeats.length})</span>
            <span>{formatCurrency(totalSelectedPrice)}</span>
          </div>
          <div className="mt-2 flex flex-wrap gap-2">
            {selectedSeats.map((seat) => (
              <button
                key={seat.id}
                type="button"
                onClick={() => onToggleSeat(seat)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#FF6B00]/50 bg-[#0B0F1A]/90 px-2.5 py-1 text-xs font-semibold text-[#F8FAFC] transition hover:border-[#EC4899] hover:bg-[#1E293B]"
              >
                <span>
                  {seat.label} ({seat.sectionName}) — {formatCurrency(seat.price)}
                </span>
                <X className="h-3 w-3 text-slate-400" />
              </button>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}
