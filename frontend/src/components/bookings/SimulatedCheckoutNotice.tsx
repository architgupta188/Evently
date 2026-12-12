import { ShieldCheck } from "lucide-react";

export function SimulatedCheckoutNotice() {
  return (
    <div className="flex items-start gap-3 rounded-2xl border border-[#743014]/40 bg-[#743014]/10 p-4 text-sm text-[#442D1C]">
      <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#743014]" />
      <div>
        <p className="font-display font-semibold text-[#442D1C]">
          Simulated Checkout
        </p>
        <p className="mt-0.5 text-xs text-[#442D1C] sm:text-sm">
          This reservation confirms your seats immediately in PostgreSQL for
          demonstration. No real payment is taken and no card is charged.
        </p>
      </div>
    </div>
  );
}
