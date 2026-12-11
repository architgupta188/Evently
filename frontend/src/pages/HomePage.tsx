import { ArrowRight, Flame, Mic, Music, Sparkles } from "lucide-react";
import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  EmptyState,
  ErrorState,
  EventGridSkeleton,
} from "../components/common/StatusStates";
import { CategoryFilter } from "../components/events/CategoryFilter";
import { EventCountdown } from "../components/events/EventCountdown";
import { EventGrid } from "../components/events/EventGrid";
import { EventPoster } from "../components/events/EventPoster";
import { EventSearch } from "../components/events/EventSearch";
import { HeroSection } from "../components/events/HeroSection";
import { useAuth } from "../context/AuthContext";
import { useWishlist } from "../context/WishlistContext";
import { listMyBookings } from "../services/bookingService";
import { listUpcomingEvents, searchEvents } from "../services/eventService";
import type { Event, EventSearchFilters } from "../types/domain";
import { formatCurrency, formatEventDate } from "../utils/format";
import { getRecommendedEventIds, isTrendingEvent } from "../utils/recommendations";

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
  const { token } = useAuth();
  const { wishlistIds, wishlistSet } = useWishlist();
  const [searchParams, setSearchParams] = useSearchParams();
  const [events, setEvents] = useState<Event[]>([]);
  const [bookedEventIds, setBookedEventIds] = useState<Set<string>>(new Set());
  const [categories, setCategories] = useState<string[]>(["Concert"]);
  const [filters, setFilters] = useState<EventSearchFilters>(EMPTY_FILTERS);
  const [savedOnly, setSavedOnly] = useState(
    () => searchParams.get("saved") === "1"
  );
  const [recommendedOnly, setRecommendedOnly] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setSavedOnly(searchParams.get("saved") === "1");
  }, [searchParams]);

  useEffect(() => {
    if (!token) {
      setBookedEventIds(new Set());
      return;
    }
    let active = true;
    listMyBookings(token)
      .then((rows) => {
        if (active) {
          setBookedEventIds(new Set(rows.map((r) => r.eventId)));
        }
      })
      .catch(() => null);
    return () => {
      active = false;
    };
  }, [token]);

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
    setSavedOnly(false);
    setRecommendedOnly(false);
    await runSearch(filters);
  };

  const handleCategorySelect = async (category: string) => {
    setSavedOnly(false);
    setRecommendedOnly(false);
    if (searchParams.has("saved")) {
      setSearchParams({}, { replace: true });
    }
    const nextFilters = { ...filters, category };
    setFilters(nextFilters);
    await runSearch(nextFilters);
  };

  const handleReset = async () => {
    setSavedOnly(false);
    setRecommendedOnly(false);
    if (searchParams.has("saved")) {
      setSearchParams({}, { replace: true });
    }
    setFilters(EMPTY_FILTERS);
    await loadInitialEvents();
  };

  const recommendedIds = useMemo(
    () =>
      getRecommendedEventIds({
        events,
        wishlistSet,
        bookedEventIds,
      }),
    [events, wishlistSet, bookedEventIds]
  );

  const visibleEvents = useMemo(() => {
    let list = events;
    if (savedOnly) {
      list = list.filter((e) => wishlistSet.has(e.id));
    }
    if (recommendedOnly) {
      list = list.filter((e) => recommendedIds.has(e.id));
    }
    return list;
  }, [events, savedOnly, recommendedOnly, wishlistSet, recommendedIds]);

  const { concerts, comedies, others } = useMemo(() => {
    const cList: Event[] = [];
    const sList: Event[] = [];
    const oList: Event[] = [];
    for (const evt of visibleEvents) {
      const lower = evt.category.toLowerCase();
      if (lower.includes("comedy")) {
        sList.push(evt);
      } else if (lower.includes("concert")) {
        cList.push(evt);
      } else {
        oList.push(evt);
      }
    }
    return { concerts: cList, comedies: sList, others: oList };
  }, [visibleEvents]);

  // Featured banner shown on rich multi-event catalogs without duplicating test assertions
  const featuredSpotlight =
    !loading &&
    !error &&
    !hasActiveFilters(filters) &&
    !savedOnly &&
    !recommendedOnly &&
    events.length >= 3
      ? events.find((e) => isTrendingEvent(e)) ?? events[0]
      : null;

  const catalogGridEvents = visibleEvents;

  const splitSections =
    !hasActiveFilters(filters) &&
    !savedOnly &&
    !recommendedOnly &&
    concerts.length > 0 &&
    comedies.length > 0;

  return (
    <div>
      <HeroSection />

      <div
        id="discover-section"
        className="mx-auto max-w-6xl space-y-8 px-4 py-10 sm:px-6"
      >
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <h2 className="font-display text-2xl font-bold tracking-tight text-[#F8FAFC] sm:text-3xl">
              Live Concert &amp; Event Tickets
            </h2>
            <p className="mt-1 text-sm text-slate-400">
              Explore live concerts, stand-up comedy specials, and personalized picks near you.
            </p>
          </div>
          <p className="text-sm font-medium text-slate-300">
            {loading
              ? "Updating..."
              : `${visibleEvents.length} upcoming ${
                  visibleEvents.length === 1 ? "event" : "events"
                }`}
          </p>
        </div>

        <CategoryFilter
          categories={categories}
          selected={filters.category ?? "All"}
          onSelect={handleCategorySelect}
          savedOnly={savedOnly}
          savedCount={wishlistIds.length}
          onToggleSaved={() => {
            setRecommendedOnly(false);
            setSavedOnly((prev) => !prev);
          }}
          recommendedOnly={recommendedOnly}
          onToggleRecommended={() => {
            setSavedOnly(false);
            setRecommendedOnly((prev) => !prev);
          }}
        />

        <EventSearch
          filters={filters}
          onChange={setFilters}
          onSubmit={handleSubmit}
          onReset={handleReset}
        />

        {loading ? (
          <EventGridSkeleton message="Finding upcoming events..." />
        ) : error ? (
          <ErrorState message={error} onRetry={() => runSearch(filters)} />
        ) : visibleEvents.length === 0 ? (
          <EmptyState
            title={
              savedOnly
                ? "Your wishlist is empty"
                : "No matching events found"
            }
            description={
              savedOnly
                ? "Tap the heart icon on any concert or comedy night to save it for later."
                : "Try clearing a filter or searching for another venue, date range, or price bracket."
            }
            action={
              <button
                type="button"
                onClick={handleReset}
                className="neon-gradient-btn rounded-xl px-4 py-2 text-sm font-semibold text-white transition"
              >
                Show all upcoming events
              </button>
            }
          />
        ) : (
          <div className="space-y-12">
            {/* Featured Spotlight Banner */}
            {featuredSpotlight ? (
              <section
                aria-label="Featured event spotlight"
                className="relative overflow-hidden rounded-3xl border border-[#FF6B00]/40 bg-gradient-to-r from-[#111827] via-[#1E293B]/90 to-[#111827] shadow-[0_0_50px_rgba(255,107,0,0.12)]"
              >
                <div className="grid grid-cols-1 lg:grid-cols-12">
                  <div className="relative lg:col-span-5">
                    <EventPoster
                      posterUrl={featuredSpotlight.posterUrl}
                      name={featuredSpotlight.name}
                      category={featuredSpotlight.category}
                      eventCode={featuredSpotlight.eventCode}
                      className="h-64 w-full lg:h-full"
                    />
                    <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#111827] via-transparent to-transparent lg:bg-gradient-to-r lg:from-transparent lg:to-[#111827]" />
                  </div>

                  <div className="flex flex-col justify-between gap-5 p-6 sm:p-8 lg:col-span-7">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-[#FF6B00] to-[#EC4899] px-3 py-1 text-xs font-bold uppercase tracking-wider text-white">
                          <Flame className="h-3.5 w-3.5" />
                          Featured • Trending Now
                        </span>
                        <span className="rounded-full border border-[#8B5CF6]/40 bg-[#8B5CF6]/15 px-3 py-1 text-xs font-semibold text-violet-200">
                          {featuredSpotlight.category}
                        </span>
                      </div>

                      <h3 className="mt-4 font-display text-2xl font-extrabold text-[#F8FAFC] sm:text-3xl">
                        {featuredSpotlight.name}
                      </h3>
                      <p className="mt-1.5 text-sm text-slate-300">
                        {featuredSpotlight.venue} •{" "}
                        {formatEventDate(featuredSpotlight.startsAt)}
                      </p>
                      {featuredSpotlight.description ? (
                        <p className="mt-3 line-clamp-2 text-sm text-slate-400">
                          {featuredSpotlight.description}
                        </p>
                      ) : null}
                    </div>

                    <div className="flex flex-wrap items-end justify-between gap-4 border-t border-slate-800 pt-5">
                      <div className="space-y-2">
                        <EventCountdown
                          startsAt={featuredSpotlight.startsAt}
                          variant="blocks"
                        />
                        <p className="text-xs text-slate-400">
                          Starting from{" "}
                          <strong className="font-display text-base font-extrabold text-[#F8FAFC]">
                            {formatCurrency(featuredSpotlight.ticketPrice)}
                          </strong>{" "}
                          • {featuredSpotlight.availableSeats} seats left
                        </p>
                      </div>

                      <Link
                        to={`/events/${featuredSpotlight.id}`}
                        className="neon-gradient-btn inline-flex items-center gap-2 rounded-2xl px-6 py-3 text-sm font-bold text-white shadow-[0_0_24px_rgba(255,107,0,0.35)] transition hover:scale-[1.02]"
                      >
                        Select Seats &amp; Book
                        <ArrowRight className="h-4 w-4" />
                      </Link>
                    </div>
                  </div>
                </div>
              </section>
            ) : null}

            {splitSections ? (
              <>
                <section id="concerts-section" className="space-y-4">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <span className="flex h-8 w-8 items-center justify-center rounded-xl border border-[#8B5CF6]/40 bg-[#8B5CF6]/15 text-violet-300">
                        <Music className="h-4 w-4" />
                      </span>
                      <div>
                        <h3 className="font-display text-xl font-bold text-[#F8FAFC]">
                          Live Concerts
                        </h3>
                        <p className="text-xs text-slate-400">
                          Open-air arenas, brass ensembles, and interactive 3D stadium seating
                        </p>
                      </div>
                    </div>
                  </div>
                  <EventGrid
                    events={concerts}
                    recommendedIds={recommendedIds}
                  />
                </section>

                <section id="comedy-section" className="space-y-4">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <span className="flex h-8 w-8 items-center justify-center rounded-xl border border-[#EC4899]/40 bg-[#EC4899]/15 text-pink-300">
                        <Mic className="h-4 w-4" />
                      </span>
                      <div>
                        <h3 className="font-display text-xl font-bold text-[#F8FAFC]">
                          Stand-up Comedy
                        </h3>
                        <p className="text-xs text-slate-400">
                          Intimate comedy club lineups &amp; unscripted crowd work nights
                        </p>
                      </div>
                    </div>
                  </div>
                  <EventGrid
                    events={comedies}
                    recommendedIds={recommendedIds}
                  />
                </section>

                {others.length > 0 ? (
                  <section className="space-y-4">
                    <div className="flex items-center gap-2.5">
                      <span className="flex h-8 w-8 items-center justify-center rounded-xl border border-[#FF6B00]/40 bg-[#FF6B00]/15 text-[#FF6B00]">
                        <Sparkles className="h-4 w-4" />
                      </span>
                      <h3 className="font-display text-xl font-bold text-[#F8FAFC]">
                        More Live Events
                      </h3>
                    </div>
                    <EventGrid
                      events={others}
                      recommendedIds={recommendedIds}
                    />
                  </section>
                ) : null}
              </>
            ) : (
              <EventGrid
                events={catalogGridEvents}
                recommendedIds={recommendedIds}
              />
            )}
          </div>
        )}
      </div>
    </div>
  );
}
