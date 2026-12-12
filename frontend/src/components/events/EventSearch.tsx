import { RotateCcw, Search } from "lucide-react";
import type { FormEvent } from "react";
import type { EventSearchFilters } from "../../types/domain";

export function EventSearch({
  filters,
  onChange,
  onSubmit,
  onReset,
}: {
  filters: EventSearchFilters;
  onChange: (next: EventSearchFilters) => void;
  onSubmit: (event: FormEvent) => void;
  onReset: () => void;
}) {
  const updateField = (key: keyof EventSearchFilters, value: string) => {
    onChange({ ...filters, [key]: value });
  };

  return (
    <form
      onSubmit={onSubmit}
      className="rounded-2xl border border-[#D7C5A5] bg-[#FFF9EF]/90 p-4 shadow-xl backdrop-blur-xl sm:p-5"
    >
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-6">
        <div className="lg:col-span-2">
          <label
            htmlFor="search-name"
            className="block text-xs font-medium text-[#746347]"
          >
            Event name
          </label>
          <div className="relative mt-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#746347]" />
            <input
              id="search-name"
              type="text"
              value={filters.name ?? ""}
              onChange={(e) => updateField("name", e.target.value)}
              placeholder="Search by event name..."
              className="w-full rounded-xl border border-[#D7C5A5] bg-[#F5EDDD]/90 py-2 pl-9 pr-3 text-sm text-[#442D1C] placeholder:text-[#746347] transition focus:border-[#743014] focus:outline-none focus:ring-2 focus:ring-[#743014]/20"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="search-venue"
            className="block text-xs font-medium text-[#746347]"
          >
            Venue
          </label>
          <input
            id="search-venue"
            type="text"
            value={filters.venue ?? ""}
            onChange={(e) => updateField("venue", e.target.value)}
            placeholder="Any venue"
            className="mt-1 w-full rounded-xl border border-[#D7C5A5] bg-[#F5EDDD]/90 px-3 py-2 text-sm text-[#442D1C] placeholder:text-[#746347] transition focus:border-[#743014] focus:outline-none focus:ring-2 focus:ring-[#743014]/20"
          />
        </div>

        <div>
          <label
            htmlFor="search-start-date"
            className="block text-xs font-medium text-[#746347]"
          >
            From date
          </label>
          <input
            id="search-start-date"
            type="date"
            value={filters.startDate ?? ""}
            onChange={(e) => updateField("startDate", e.target.value)}
            className="mt-1 w-full rounded-xl border border-[#D7C5A5] bg-[#F5EDDD]/90 px-3 py-2 text-sm text-[#442D1C] focus:border-[#743014] focus:outline-none"
          />
        </div>

        <div>
          <label
            htmlFor="search-min-price"
            className="block text-xs font-medium text-[#746347]"
          >
            Min price (₹)
          </label>
          <input
            id="search-min-price"
            type="number"
            min="0"
            value={filters.minPrice ?? ""}
            onChange={(e) => updateField("minPrice", e.target.value)}
            placeholder="0"
            className="mt-1 w-full rounded-xl border border-[#D7C5A5] bg-[#F5EDDD]/90 px-3 py-2 text-sm text-[#442D1C] placeholder:text-[#746347] focus:border-[#743014] focus:outline-none"
          />
        </div>

        <div>
          <label
            htmlFor="search-max-price"
            className="block text-xs font-medium text-[#746347]"
          >
            Max price (₹)
          </label>
          <input
            id="search-max-price"
            type="number"
            min="0"
            value={filters.maxPrice ?? ""}
            onChange={(e) => updateField("maxPrice", e.target.value)}
            placeholder="5000"
            className="mt-1 w-full rounded-xl border border-[#D7C5A5] bg-[#F5EDDD]/90 px-3 py-2 text-sm text-[#442D1C] placeholder:text-[#746347] focus:border-[#743014] focus:outline-none"
          />
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#D7C5A5] pt-3">
        <div className="flex items-center gap-2">
          <label
            htmlFor="search-end-date"
            className="text-xs font-medium text-[#746347]"
          >
            To date
          </label>
          <input
            id="search-end-date"
            type="date"
            value={filters.endDate ?? ""}
            onChange={(e) => updateField("endDate", e.target.value)}
            className="rounded-xl border border-[#D7C5A5] bg-[#F5EDDD]/90 px-3 py-1.5 text-xs text-[#442D1C] focus:border-[#743014] focus:outline-none"
          />
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onReset}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#D7C5A5] bg-[#E8D1A7] px-4 py-2 text-sm font-medium text-[#442D1C] transition hover:border-[#84592B] hover:text-[#743014] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#743014]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset
          </button>
          <button
            type="submit"
            className="neon-gradient-btn rounded-xl px-5 py-2 text-sm font-semibold text-white shadow-md shadow-[#743014]/20 transition hover:opacity-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#743014]"
          >
            Search events
          </button>
        </div>
      </div>
    </form>
  );
}
