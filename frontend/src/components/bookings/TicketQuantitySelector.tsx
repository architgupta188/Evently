import { Minus, Plus } from "lucide-react";

export function TicketQuantitySelector({
  value,
  maxSeats,
  onChange,
  error,
}: {
  value: string;
  maxSeats: number;
  onChange: (nextValue: string) => void;
  error: string | null;
}) {
  const numeric = Number(value);
  const canDecrease = Number.isInteger(numeric) && numeric > 1;
  const canIncrease = Number.isInteger(numeric) && numeric < maxSeats;

  return (
    <div>
      <label
        htmlFor="ticket-quantity"
        className="block text-sm font-medium text-slate-200"
      >
        Ticket quantity
      </label>
      <div className="mt-2 flex items-center gap-3">
        <button
          type="button"
          onClick={() => onChange(String(Math.max(1, (numeric || 1) - 1)))}
          disabled={!canDecrease}
          aria-label="Decrease ticket quantity"
          className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-700 bg-[#1E293B] text-[#F8FAFC] transition hover:border-slate-500 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <Minus className="h-4 w-4" />
        </button>

        <input
          id="ticket-quantity"
          type="number"
          inputMode="numeric"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="h-10 w-24 rounded-xl border border-slate-700 bg-[#0B0F1A] px-3 text-center text-base font-semibold text-[#F8FAFC] focus:border-[#FF6B00] focus:outline-none focus:ring-2 focus:ring-[#FF6B00]/25"
        />

        <button
          type="button"
          onClick={() => onChange(String((numeric || 0) + 1))}
          disabled={!canIncrease}
          aria-label="Increase ticket quantity"
          className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-700 bg-[#1E293B] text-[#F8FAFC] transition hover:border-slate-500 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <Plus className="h-4 w-4" />
        </button>

        <span className="text-xs text-slate-400">
          {maxSeats} seats available
        </span>
      </div>

      {error ? (
        <p role="alert" className="mt-2 text-sm font-medium text-red-400">
          {error}
        </p>
      ) : null}
    </div>
  );
}
