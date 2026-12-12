import { motion } from "framer-motion";
import { ArrowRight, Calendar, Flame, Heart, MapPin, Sparkles } from "lucide-react";
import { Link } from "react-router-dom";
import { useWishlist } from "../../context/WishlistContext";
import type { Event } from "../../types/domain";
import { formatCurrency, formatEventDate } from "../../utils/format";
import { isTrendingEvent } from "../../utils/recommendations";
import { AvailabilityLabel } from "./AvailabilityLabel";
import { EventCountdown } from "./EventCountdown";
import { EventPoster } from "./EventPoster";

export function EventCard({
  event,
  recommended = false,
}: {
  event: Event;
  recommended?: boolean;
}) {
  const { isWishlisted, toggleWishlist } = useWishlist();
  const saved = isWishlisted(event.id);
  const trending = isTrendingEvent(event);

  return (
    <motion.article
      whileHover={{ y: -4 }}
      transition={{ type: "spring", stiffness: 320, damping: 24 }}
      className="group flex flex-col overflow-hidden rounded-2xl border border-[#D7C5A5] bg-[#FFF9EF] shadow-sm transition hover:border-[#84592B] hover:shadow-[0_12px_28px_rgba(68,45,28,0.12)]"
    >
      <div className="relative overflow-hidden">
        <Link to={`/events/${event.id}`} className="block">
          <EventPoster
            posterUrl={event.posterUrl}
            name={event.name}
            category={event.category}
            eventCode={event.eventCode}
            className="h-48 w-full transition duration-500 group-hover:scale-105"
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#442D1C]/65 via-transparent to-transparent" />
        </Link>

        {/* Top overlays: Category badge & Wishlist heart */}
        <div className="pointer-events-none absolute inset-x-3 top-3 flex items-center justify-between gap-2">
          <span className="truncate rounded-full border border-[#D7C5A5] bg-[#FFF9EF]/95 px-2.5 py-1 text-[11px] font-semibold text-[#442D1C] backdrop-blur-md">
            {event.category}
          </span>

          <button
            type="button"
            onClick={() => toggleWishlist(event.id)}
            aria-label={saved ? `Remove ${event.name} from wishlist` : `Save ${event.name} to wishlist`}
            aria-pressed={saved}
            className="pointer-events-auto flex h-8 w-8 items-center justify-center rounded-full border border-[#D7C5A5] bg-[#FFF9EF]/95 text-[#442D1C] backdrop-blur-md transition hover:scale-110 hover:border-[#743014]"
          >
            <Heart
              className={`h-4 w-4 transition ${
                saved ? "fill-[#743014] text-[#743014]" : "text-[#442D1C]"
              }`}
            />
          </button>
        </div>

        {/* Bottom overlays: Trending / Recommended & Countdown */}
        <div className="pointer-events-none absolute inset-x-3 bottom-2.5 flex flex-wrap items-center justify-between gap-1.5">
          <div className="flex items-center gap-1.5">
            {trending ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-[#743014] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#FFF9EF] shadow">
                <Flame className="h-3 w-3" />
                Trending
              </span>
            ) : null}
            {recommended ? (
              <span className="inline-flex items-center gap-1 rounded-full border border-[#D7C5A5] bg-[#E8D1A7]/95 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#442D1C]">
                <Sparkles className="h-3 w-3 text-[#743014]" />
                For You
              </span>
            ) : null}
          </div>

          <EventCountdown startsAt={event.startsAt} variant="pill" />
        </div>
      </div>

      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-center justify-between gap-2">
          <AvailabilityLabel
            availableSeats={event.availableSeats}
            startsAt={event.startsAt}
          />
          {event.venueId ? (
            <span className="rounded-full border border-[#9D9167]/35 bg-[#9D9167]/10 px-2.5 py-0.5 text-[11px] font-medium text-[#442D1C]">
              Interactive Seats
            </span>
          ) : null}
        </div>

        <h3 className="mt-3 font-display text-lg font-bold tracking-tight text-[#442D1C]">
          <Link
            to={`/events/${event.id}`}
            className="transition hover:text-[#743014] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#743014]"
          >
            {event.name}
          </Link>
        </h3>

        <dl className="mt-3 space-y-1.5 text-sm text-[#746347]">
          <div className="flex items-center gap-2">
            <MapPin className="h-4 w-4 shrink-0 text-[#743014]" />
            <dd className="truncate">{event.venue}</dd>
          </div>
          <div className="flex items-center gap-2">
            <Calendar className="h-4 w-4 shrink-0 text-[#84592B]" />
            <dd>{formatEventDate(event.startsAt)}</dd>
          </div>
        </dl>

        <div className="mt-auto flex items-center justify-between border-t border-[#D7C5A5] pt-4 mt-5">
          <div>
            <span className="block text-[11px] uppercase tracking-wider text-[#746347]">
              From
            </span>
            <span className="font-display text-lg font-extrabold text-[#442D1C]">
              {formatCurrency(event.ticketPrice)}
            </span>
          </div>

          <Link
            to={`/events/${event.id}`}
            className="neon-gradient-btn inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-sm font-semibold text-white shadow-md shadow-[#743014]/20 transition hover:scale-[1.03] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#743014]"
          >
            View event
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    </motion.article>
  );
}
