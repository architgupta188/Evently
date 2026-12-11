import { motion } from "framer-motion";
import type { Event, SeatItem } from "../../types/domain";
import { formatCurrency, formatEventDate } from "../../utils/format";
import { EventPoster } from "../events/EventPoster";

export function OrderSummary({
  event,
  quantity,
  selectedSeats,
}: {
  event: Event;
  quantity: number;
  selectedSeats?: SeatItem[];
}) {
  const isSeatMode = selectedSeats !== undefined;
  const safeQuantity = Number.isInteger(quantity) && quantity > 0 ? quantity : 0;
  const total = isSeatMode
    ? selectedSeats.reduce((sum, seat) => sum + seat.price, 0)
    : event.ticketPrice * safeQuantity;

  return (
    <div
      data-testid="order-summary"
      className="rounded-2xl border border-slate-700/70 bg-[#111827]/95 p-6 shadow-2xl backdrop-blur-xl lg:sticky lg:top-24"
    >
      <h2 className="font-display text-base font-bold text-[#F8FAFC]">
        Your selection
      </h2>

      {/* Event Preview Strip */}
      <div className="mt-4 flex items-center gap-3 rounded-xl border border-slate-800 bg-[#0B0F1A]/85 p-2.5">
        <EventPoster
          posterUrl={event.posterUrl}
          name={event.name}
          category={event.category}
          eventCode={event.eventCode}
          className="h-14 w-16 shrink-0 rounded-lg"
        />
        <div className="min-w-0">
          <p className="truncate font-display text-sm font-bold text-[#F8FAFC]">
            {event.name}
          </p>
          <p className="truncate text-[11px] text-slate-400">{event.venue}</p>
          <p className="truncate text-[11px] text-[#EC4899]">
            {formatEventDate(event.startsAt)}
          </p>
        </div>
      </div>

      <dl className="mt-4 space-y-2.5 border-b border-slate-800 pb-4 text-sm">
        {isSeatMode ? (
          <>
            <div className="flex justify-between gap-4">
              <dt className="text-slate-400">Selected seats</dt>
              <dd className="font-semibold text-[#F8FAFC]">
                {selectedSeats.length}
              </dd>
            </div>
            {selectedSeats.length === 0 ? (
              <p className="text-xs italic text-slate-500">
                Pick one or more seats on the 2D or 3D auditorium map.
              </p>
            ) : (
              selectedSeats.map((seat) => (
                <div key={seat.id} className="flex justify-between gap-4 text-xs">
                  <dt className="text-slate-300">
                    <span className="font-semibold text-[#F8FAFC]">
                      {seat.label}
                    </span>{" "}
                    • {seat.sectionName}
                  </dt>
                  <dd className="font-medium text-[#F8FAFC]">
                    {formatCurrency(seat.price)}
                  </dd>
                </div>
              ))
            )}
          </>
        ) : (
          <>
            <div className="flex justify-between gap-4">
              <dt className="text-slate-400">Ticket price</dt>
              <dd className="font-medium text-[#F8FAFC]">
                {formatCurrency(event.ticketPrice)}
              </dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-slate-400">Quantity</dt>
              <dd className="font-medium text-[#F8FAFC]">{safeQuantity}</dd>
            </div>
          </>
        )}

        <div className="flex justify-between gap-4 pt-1 text-xs">
          <dt className="text-slate-400">Convenience fee (simulated)</dt>
          <dd className="font-medium text-emerald-400">₹0.00</dd>
        </div>
      </dl>

      <div className="mt-4 flex items-center justify-between">
        <span className="text-sm font-semibold text-slate-300">Total</span>
        <motion.span
          key={total}
          initial={{ scale: 1.08, color: "#FF6B00" }}
          animate={{ scale: 1, color: "#F8FAFC" }}
          transition={{ duration: 0.2 }}
          data-testid="order-total"
          className="font-display text-2xl font-extrabold text-[#F8FAFC]"
        >
          {formatCurrency(total)}
        </motion.span>
      </div>
    </div>
  );
}
