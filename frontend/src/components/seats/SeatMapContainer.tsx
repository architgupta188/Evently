import { Box, Check, Eye, Grid2x2, Share2, Users, X } from "lucide-react";
import { useState } from "react";
import type { EventSeatsResponse, SeatItem } from "../../types/domain";
import { formatCurrency } from "../../utils/format";
import { findAdjacentSeats } from "../../utils/recommendations";
import { SeatAvailabilityIndicator } from "../events/SeatAvailabilityIndicator";
import { SeatLegend } from "./SeatLegend";
import { SeatLockTimer } from "./SeatLockTimer";
import { SeatMap2D } from "./SeatMap2D";
import { SeatMap3D } from "./SeatMap3D";
import { SeatPreviewModal } from "./SeatPreviewModal";

export function SeatMapContainer({
  eventId,
  seatMap,
  selectedSeats,
  onToggleSeat,
  onSelectGroup,
  lockExpiresAt,
  onLockExpire,
  onReleaseLock,
  expiredMessage,
}: {
  eventId?: string;
  seatMap: EventSeatsResponse;
  selectedSeats: SeatItem[];
  onToggleSeat: (seat: SeatItem) => void;
  onSelectGroup?: (seats: SeatItem[]) => void;
  lockExpiresAt?: string | null;
  onLockExpire?: () => void;
  onReleaseLock?: () => void;
  expiredMessage?: string | null;
}) {
  const [viewMode, setViewMode] = useState<"2d" | "3d">("2d");
  const [hoveredSeat, setHoveredSeat] = useState<SeatItem | null>(null);
  const [modalSeat, setModalSeat] = useState<SeatItem | null>(null);
  const [povSeat3D, setPovSeat3D] = useState<SeatItem | null>(null);
  const [groupNotice, setGroupNotice] = useState<string | null>(null);
  const [copiedInvite, setCopiedInvite] = useState(false);

  const selectedIds = new Set(selectedSeats.map((s) => s.id));
  const totalSelectedPrice = selectedSeats.reduce((sum, s) => sum + s.price, 0);
  const activeInspectSeat = hoveredSeat ?? selectedSeats[selectedSeats.length - 1] ?? null;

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

  const handleOpenViewFromSeat = (targetSeat?: SeatItem | null) => {
    const chosen = targetSeat ?? activeInspectSeat ?? seatMap.seats.find((s) => s.status === "available") ?? seatMap.seats[0] ?? null;
    if (!chosen) return;
    if (viewMode === "3d") {
      setPovSeat3D(chosen);
    }
    setModalSeat(chosen);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-lg font-bold text-[#442D1C]">
            Select your seats
          </h2>
          <p className="text-xs text-[#746347]">
            {seatMap.venueName} • Live VIP, Premium &amp; General inventory
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => handleOpenViewFromSeat()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#D7C5A5] bg-[#E8D1A7] px-3 py-1.5 text-xs font-semibold text-[#442D1C] transition hover:border-[#9D9167]/70 hover:text-[#743014]"
          >
            <Eye className="h-3.5 w-3.5 text-[#9D9167]" />
            View from Seat
          </button>

          <div
            className="inline-flex rounded-xl border border-[#D7C5A5] bg-[#F5EDDD] p-1"
            role="group"
            aria-label="Seat map view mode"
          >
            <button
              type="button"
              onClick={() => setViewMode("2d")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                viewMode === "2d"
                  ? "neon-gradient-btn text-white shadow"
                  : "text-[#746347] hover:text-[#743014]"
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
                  : "text-[#746347] hover:text-[#743014]"
              }`}
            >
              <Box className="h-3.5 w-3.5" />
              3D View
            </button>
          </div>
        </div>
      </div>

      {/* Group Booking Helper Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#D7C5A5] bg-[#F5EDDD]/80 px-3.5 py-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#442D1C]">
            <Users className="h-3.5 w-3.5 text-[#84592B]" />
            Group booking:
          </span>
          {[2, 4].map((count) => (
            <button
              key={count}
              type="button"
              onClick={() => handleGroupPick(count)}
              className="rounded-lg border border-[#D7C5A5] bg-[#E8D1A7] px-2.5 py-1 text-xs font-semibold text-[#442D1C] transition hover:border-[#743014]/60 hover:text-[#743014]"
            >
              {count} Together
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={handleShareGroup}
          className="inline-flex items-center gap-1.5 rounded-lg border border-[#D7C5A5] bg-[#E8D1A7] px-2.5 py-1 text-xs font-medium text-[#442D1C] transition hover:border-[#84592B] hover:text-[#743014]"
        >
          {copiedInvite ? (
            <>
              <Check className="h-3.5 w-3.5 text-emerald-700" />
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
        <p className="text-xs font-medium text-[#743014]">{groupNotice}</p>
      ) : null}

      <SeatAvailabilityIndicator
        availableSeats={seatMap.availableSeats}
        totalSeats={seatMap.totalSeats}
        sections={seatMap.sections}
      />

      <SeatLockTimer
        expiresAt={lockExpiresAt ?? null}
        onExpire={() => onLockExpire?.()}
        onRelease={onReleaseLock}
        expiredMessage={expiredMessage}
      />

      <SeatLegend />

      {viewMode === "2d" ? (
        <SeatMap2D
          seatMap={seatMap}
          selectedIds={selectedIds}
          previewSeat={modalSeat ?? activeInspectSeat}
          onToggleSeat={onToggleSeat}
          onHoverSeat={setHoveredSeat}
        />
      ) : (
        <SeatMap3D
          seatMap={seatMap}
          selectedIds={selectedIds}
          povSeat={povSeat3D}
          onClearPov={() => setPovSeat3D(null)}
          onToggleSeat={onToggleSeat}
          onHoverSeat={setHoveredSeat}
          onFallbackTo2D={() => setViewMode("2d")}
        />
      )}

      {/* Hover Seat Inspector */}
      <div className="flex min-h-[46px] flex-wrap items-center justify-between gap-2 rounded-xl border border-[#D7C5A5] bg-[#F5EDDD]/90 px-4 py-2.5 text-xs">
        {hoveredSeat ? (
          <>
            <div>
              <span className="font-bold text-[#743014]">{hoveredSeat.label}</span>
              <span className="ml-2 text-[#442D1C]">
                Section: <strong className="text-[#442D1C]">{hoveredSeat.sectionName}</strong> • Row {hoveredSeat.rowLabel}, Seat {hoveredSeat.seatNumber}
                {hoveredSeat.status === "locked" && !hoveredSeat.lockedByMe
                  ? " • Held by another user"
                  : hoveredSeat.status === "booked"
                    ? " • Booked"
                    : ""}
              </span>
            </div>
            <span className="font-display font-bold text-[#442D1C]">
              {formatCurrency(hoveredSeat.price)}
            </span>
          </>
        ) : (
          <span className="text-[#746347]">
            Hover or focus on any seat to inspect its number, section, and zone price.
          </span>
        )}
      </div>

      {/* Selected Seats Summary */}
      {selectedSeats.length > 0 ? (
        <div className="rounded-xl border border-[#743014]/40 bg-[#743014]/10 p-4">
          <div className="flex items-center justify-between text-xs font-semibold text-[#442D1C]">
            <span>Selected seats ({selectedSeats.length})</span>
            <span>{formatCurrency(totalSelectedPrice)}</span>
          </div>
          <div className="mt-2 flex flex-wrap gap-2">
            {selectedSeats.map((seat) => (
              <div
                key={seat.id}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#743014]/50 bg-[#F5EDDD]/90 px-2.5 py-1 text-xs font-semibold text-[#442D1C]"
              >
                <button
                  type="button"
                  onClick={() => handleOpenViewFromSeat(seat)}
                  title="Preview stage view from this seat"
                  className="text-[#743014] transition hover:text-[#743014]"
                  aria-label={`View stage from ${seat.label}`}
                >
                  <Eye className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => onToggleSeat(seat)}
                  className="inline-flex items-center gap-1.5 transition hover:text-[#743014]"
                >
                  <span>
                    {seat.label} ({seat.sectionName}) — {formatCurrency(seat.price)}
                  </span>
                  <X className="h-3 w-3 text-[#746347]" />
                </button>
              </div>
            ))}
          </div>
        </div>
      ) : null}

      <SeatPreviewModal
        eventId={eventId ?? seatMap.eventId}
        seatMap={seatMap}
        seat={modalSeat}
        isSelected={modalSeat ? selectedIds.has(modalSeat.id) : false}
        onSelectSeat={onToggleSeat}
        onClose={() => {
          setModalSeat(null);
          setPovSeat3D(null);
        }}
      />
    </div>
  );
}
