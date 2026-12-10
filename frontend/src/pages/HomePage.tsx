import { useCallback, useEffect, useState, type FormEvent } from "react";
import { EmptyState, ErrorState, LoadingState } from "../components/common/StatusStates";
import { CategoryFilter } from "../components/events/CategoryFilter";
import { EventGrid } from "../components/events/EventGrid";
import { EventSearch } from "../components/events/EventSearch";
import { HeroSection } from "../components/events/HeroSection";
import { listUpcomingEvents, searchEvents } from "../services/eventService";
import type { Event, EventSearchFilters } from "../types/domain";

const EMPTY_FILTERS: EventSearchFilters = {
  name: "",
  venue: "",
  category: "All",
  startDate: "",
  endDate: "",
  minPrice: "",
  maxPrice: "",
};

function hasActiveFilters(filters: EventSearchFilters): boolean {
  return Boolean(
    filters.name?.trim() ||
      filters.venue?.trim() ||
      (filters.category && filters.category !== "All") ||
      filters.startDate?.trim() ||
      filters.endDate?.trim() ||
      filters.minPrice?.trim() ||
      filters.maxPrice?.trim()
  );
}

export function HomePage() {
  const [events, setEvents] = useState<Event[]>([]);
  const [categories, setCategories] = useState<string[]>(["Concert"]);
  const [filters, setFilters] = useState<EventSearchFilters>(EMPTY_FILTERS);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadInitialEvents = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await listUpcomingEvents();
      setEvents(data);
      const discovered = Array.from(new Set(data.map((e) => e.category)));
      if (discovered.length > 0) {
        setCategories(discovered);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load events");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadInitialEvents();
  }, [loadInitialEvents]);

  const runSearch = async (nextFilters: EventSearchFilters) => {
    if (!hasActiveFilters(nextFilters)) {
      await loadInitialEvents();
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const data = await searchEvents(nextFilters);
      setEvents(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to search events");
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    await runSearch(filters);
  };

  const handleCategorySelect = async (category: string) => {
    const nextFilters = { ...filters, category };
    setFilters(nextFilters);
    await runSearch(nextFilters);
  };

  const handleReset = async () => {
    setFilters(EMPTY_FILTERS);
    await loadInitialEvents();
  };

  return (
    <div>
      <HeroSection />

      <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <CategoryFilter
            categories={categories}
            selected={filters.category ?? "All"}
            onSelect={handleCategorySelect}
          />
          <p className="text-sm text-[#737373]">
            {loading ? "Updating..." : `${events.length} upcoming events`}
          </p>
        </div>

        <EventSearch
          filters={filters}
          onChange={setFilters}
          onSubmit={handleSubmit}
          onReset={handleReset}
        />

        {loading ? (
          <LoadingState message="Finding upcoming events..." />
        ) : error ? (
          <ErrorState message={error} onRetry={() => runSearch(filters)} />
        ) : events.length === 0 ? (
          <EmptyState
            title="No matching events found"
            description="Try clearing a filter or searching for another venue, date range, or price bracket."
            action={
              <button
                type="button"
                onClick={handleReset}
                className="rounded-xl bg-[#F97316] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#EA580C]"
              >
                Show all upcoming events
              </button>
            }
          />
        ) : (
          <EventGrid events={events} />
        )}
      </div>
    </div>
  );
}
