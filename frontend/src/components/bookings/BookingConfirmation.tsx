import { CheckCircle2 } from "lucide-react";
import type { Booking } from "../../types/domain";
import { DigitalTicket } from "./DigitalTicket";

export function BookingConfirmation({ booking }: { booking: Booking }) {
  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-400">
          <CheckCircle2 className="h-7 w-7" />
        </div>
        <div>
          <h2 className="font-display text-2xl font-extrabold text-[#F8FAFC]">
            Booking Confirmed
          </h2>
          <p className="text-sm text-slate-400">
            Booking ID:{" "}
            <strong className="font-mono text-[#F8FAFC]">{booking.id}</strong>
          </p>
        </div>
      </div>

      <DigitalTicket booking={booking} />
    </div>
  );
}
