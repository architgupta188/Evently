import { ShieldCheck } from "lucide-react";

export function SimulatedCheckoutNotice() {
  return (
    <div className="flex items-start gap-3 rounded-2xl border border-[#FF6B00]/40 bg-[#FF6B00]/10 p-4 text-sm text-[#F8FAFC]">
      <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#FF6B00]" />
      <div>
        <p className="font-display font-semibold text-[#F8FAFC]">
          Simulated Checkout
        </p>
        <p className="mt-0.5 text-xs text-slate-300 sm:text-sm">
          This reservation confirms your seats immediately in PostgreSQL for
          demonstration. No real payment is taken and no card is charged.
        </p>
      </div>
    </div>
  );
}
