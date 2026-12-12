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
        className="block text-sm font-medium text-[#442D1C]"
      >
        Ticket quantity
      </label>
      <div className="mt-2 flex items-center gap-3">
        <button
          type="button"
          onClick={() => onChange(String(Math.max(1, (numeric || 1) - 1)))}
          disabled={!canDecrease}
          aria-label="Decrease ticket quantity"
          className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#D7C5A5] bg-[#E8D1A7] text-[#442D1C] transition hover:border-[#84592B] disabled:cursor-not-allowed disabled:opacity-40"
        >
          <Minus className="h-4 w-4" />
        </button>

        <input
          id="ticket-quantity"
          type="number"
          inputMode="numeric"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="h-10 w-24 rounded-xl border border-[#D7C5A5] bg-[#F5EDDD] px-3 text-center text-base font-semibold text-[#442D1C] focus:border-[#743014] focus:outline-none focus:ring-2 focus:ring-[#743014]/25"
        />

        <button
          type="button"
          onClick={() => onChange(String((numeric || 0) + 1))}
          disabled={!canIncrease}
          aria-label="Increase ticket quantity"
          className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#D7C5A5] bg-[#E8D1A7] text-[#442D1C] transition hover:border-[#84592B] disabled:cursor-not-allowed disabled:opacity-40"
        >
          <Plus className="h-4 w-4" />
        </button>

        <span className="text-xs text-[#746347]">
          {maxSeats} seats available
        </span>
      </div>

      {error ? (
        <p role="alert" className="mt-2 text-sm font-medium text-red-700">
          {error}
        </p>
      ) : null}
    </div>
  );
}
