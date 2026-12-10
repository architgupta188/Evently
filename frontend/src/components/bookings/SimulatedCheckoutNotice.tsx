import { Info } from "lucide-react";

export function SimulatedCheckoutNotice() {
  return (
    <div className="flex items-start gap-3 rounded-2xl border border-orange-200 bg-orange-50 p-4 text-sm text-[#171717]">
      <Info className="mt-0.5 h-5 w-5 shrink-0 text-[#F97316]" />
      <div>
        <p className="font-semibold text-[#171717]">Simulated Checkout</p>
        <p className="mt-0.5 text-[#737373]">
          This reservation confirms your seats immediately for demonstration. No
          real payment is taken and no card is charged.
        </p>
      </div>
    </div>
  );
}
