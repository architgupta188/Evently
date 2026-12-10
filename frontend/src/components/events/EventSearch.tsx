import { Search } from "lucide-react";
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
      className="rounded-2xl border border-[#E7E5E4] bg-white p-4 shadow-xs sm:p-5"
    >
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-6">
        <div className="lg:col-span-2">
          <label htmlFor="search-name" className="block text-xs font-medium text-[#737373]">
            Event name
          </label>
          <div className="relative mt-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#737373]" />
            <input
              id="search-name"
              type="text"
              value={filters.name ?? ""}
              onChange={(e) => updateField("name", e.target.value)}
              placeholder="Search by event name..."
              className="w-full rounded-xl border border-[#E7E5E4] bg-[#FAFAF9] py-2 pl-9 pr-3 text-sm text-[#171717] placeholder:text-[#737373] focus:border-[#F97316] focus:bg-white focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label htmlFor="search-venue" className="block text-xs font-medium text-[#737373]">
            Venue
          </label>
          <input
            id="search-venue"
            type="text"
            value={filters.venue ?? ""}
            onChange={(e) => updateField("venue", e.target.value)}
            placeholder="Any venue"
            className="mt-1 w-full rounded-xl border border-[#E7E5E4] bg-[#FAFAF9] px-3 py-2 text-sm text-[#171717] placeholder:text-[#737373] focus:border-[#F97316] focus:bg-white focus:outline-none"
          />
        </div>

        <div>
          <label htmlFor="search-start-date" className="block text-xs font-medium text-[#737373]">
            From date
          </label>
          <input
            id="search-start-date"
            type="date"
            value={filters.startDate ?? ""}
            onChange={(e) => updateField("startDate", e.target.value)}
            className="mt-1 w-full rounded-xl border border-[#E7E5E4] bg-[#FAFAF9] px-3 py-2 text-sm text-[#171717] focus:border-[#F97316] focus:bg-white focus:outline-none"
          />
        </div>

        <div>
          <label htmlFor="search-min-price" className="block text-xs font-medium text-[#737373]">
            Min price (₹)
          </label>
          <input
            id="search-min-price"
            type="number"
            min="0"
            value={filters.minPrice ?? ""}
            onChange={(e) => updateField("minPrice", e.target.value)}
            placeholder="0"
            className="mt-1 w-full rounded-xl border border-[#E7E5E4] bg-[#FAFAF9] px-3 py-2 text-sm text-[#171717] focus:border-[#F97316] focus:bg-white focus:outline-none"
          />
        </div>

        <div>
          <label htmlFor="search-max-price" className="block text-xs font-medium text-[#737373]">
            Max price (₹)
          </label>
          <input
            id="search-max-price"
            type="number"
            min="0"
            value={filters.maxPrice ?? ""}
            onChange={(e) => updateField("maxPrice", e.target.value)}
            placeholder="5000"
            className="mt-1 w-full rounded-xl border border-[#E7E5E4] bg-[#FAFAF9] px-3 py-2 text-sm text-[#171717] focus:border-[#F97316] focus:bg-white focus:outline-none"
          />
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#E7E5E4] pt-3">
        <div className="flex items-center gap-2">
          <label htmlFor="search-end-date" className="text-xs font-medium text-[#737373]">
            To date
          </label>
          <input
            id="search-end-date"
            type="date"
            value={filters.endDate ?? ""}
            onChange={(e) => updateField("endDate", e.target.value)}
            className="rounded-xl border border-[#E7E5E4] bg-[#FAFAF9] px-3 py-1.5 text-xs text-[#171717] focus:border-[#F97316] focus:bg-white focus:outline-none"
          />
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onReset}
            className="rounded-xl border border-[#E7E5E4] bg-white px-4 py-2 text-sm font-medium text-[#737373] transition hover:text-[#171717] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F97316]"
          >
            Reset
          </button>
          <button
            type="submit"
            className="rounded-xl bg-[#F97316] px-5 py-2 text-sm font-semibold text-white transition hover:bg-[#EA580C] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F97316]"
          >
            Search Events
          </button>
        </div>
      </div>
    </form>
  );
}
