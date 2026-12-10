import type { Event } from "../../types/domain";
import { formatCurrency } from "../../utils/format";

export function OrderSummary({
  event,
  quantity,
}: {
  event: Event;
  quantity: number;
}) {
  const safeQuantity = Number.isInteger(quantity) && quantity > 0 ? quantity : 0;
  const total = event.ticketPrice * safeQuantity;

  return (
    <div className="rounded-2xl border border-[#E7E5E4] bg-white p-6 shadow-xs">
      <h2 className="text-base font-bold text-[#171717]">Order summary</h2>
      <dl className="mt-4 space-y-3 border-b border-[#E7E5E4] pb-4 text-sm">
        <div className="flex justify-between gap-4">
          <dt className="text-[#737373]">Event</dt>
          <dd className="text-right font-medium text-[#171717]">{event.name}</dd>
        </div>
        <div className="flex justify-between gap-4">
          <dt className="text-[#737373]">Ticket price</dt>
          <dd className="font-medium text-[#171717]">
            {formatCurrency(event.ticketPrice)}
          </dd>
        </div>
        <div className="flex justify-between gap-4">
          <dt className="text-[#737373]">Quantity</dt>
          <dd className="font-medium text-[#171717]">{safeQuantity}</dd>
        </div>
      </dl>

      <div className="mt-4 flex items-center justify-between">
        <span className="text-sm font-semibold text-[#171717]">Estimated total</span>
        <span className="text-2xl font-bold text-[#171717]">
          {formatCurrency(total)}
        </span>
      </div>
    </div>
  );
}
