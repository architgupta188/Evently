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
      className="group flex flex-col overflow-hidden rounded-2xl border border-slate-700/70 bg-gradient-to-b from-[#1E293B]/90 to-[#111827] shadow-lg transition hover:border-[#FF6B00]/60 hover:shadow-[0_14px_38px_rgba(255,107,0,0.14)]"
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
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#111827] via-transparent to-[#0B0F1A]/50" />
        </Link>

        {/* Top overlays: Category badge & Wishlist heart */}
        <div className="pointer-events-none absolute inset-x-3 top-3 flex items-center justify-between gap-2">
          <span className="truncate rounded-full border border-white/15 bg-[#0B0F1A]/80 px-2.5 py-1 text-[11px] font-semibold text-[#F8FAFC] backdrop-blur-md">
            {event.category}
          </span>

          <button
            type="button"
            onClick={() => toggleWishlist(event.id)}
            aria-label={saved ? `Remove ${event.name} from wishlist` : `Save ${event.name} to wishlist`}
            aria-pressed={saved}
            className="pointer-events-auto flex h-8 w-8 items-center justify-center rounded-full border border-white/15 bg-[#0B0F1A]/80 text-white backdrop-blur-md transition hover:scale-110 hover:border-[#EC4899]/70"
          >
            <Heart
              className={`h-4 w-4 transition ${
                saved ? "fill-[#EC4899] text-[#EC4899]" : "text-slate-200"
              }`}
            />
          </button>
        </div>

        {/* Bottom overlays: Trending / Recommended & Countdown */}
        <div className="pointer-events-none absolute inset-x-3 bottom-2.5 flex flex-wrap items-center justify-between gap-1.5">
          <div className="flex items-center gap-1.5">
            {trending ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-[#FF6B00] to-[#EC4899] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white shadow">
                <Flame className="h-3 w-3" />
                Trending
              </span>
            ) : null}
            {recommended ? (
              <span className="inline-flex items-center gap-1 rounded-full border border-[#8B5CF6]/50 bg-[#8B5CF6]/30 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-violet-100 backdrop-blur">
                <Sparkles className="h-3 w-3 text-[#EC4899]" />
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
            <span className="rounded-full border border-[#8B5CF6]/35 bg-[#8B5CF6]/10 px-2.5 py-0.5 text-[11px] font-medium text-violet-200">
              2D / 3D Seats
            </span>
          ) : null}
        </div>

        <h3 className="mt-3 font-display text-lg font-bold tracking-tight text-[#F8FAFC]">
          <Link
            to={`/events/${event.id}`}
            className="transition hover:text-[#FF6B00] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF6B00]"
          >
            {event.name}
          </Link>
        </h3>

        <dl className="mt-3 space-y-1.5 text-sm text-slate-400">
          <div className="flex items-center gap-2">
            <MapPin className="h-4 w-4 shrink-0 text-[#FF6B00]" />
            <dd className="truncate">{event.venue}</dd>
          </div>
          <div className="flex items-center gap-2">
            <Calendar className="h-4 w-4 shrink-0 text-[#EC4899]" />
            <dd>{formatEventDate(event.startsAt)}</dd>
          </div>
        </dl>

        <div className="mt-auto flex items-center justify-between border-t border-slate-800 pt-4 mt-5">
          <div>
            <span className="block text-[11px] uppercase tracking-wider text-slate-400">
              From
            </span>
            <span className="font-display text-lg font-extrabold text-[#F8FAFC]">
              {formatCurrency(event.ticketPrice)}
            </span>
          </div>

          <Link
            to={`/events/${event.id}`}
            className="neon-gradient-btn inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-sm font-semibold text-white shadow-[0_0_20px_rgba(255,107,0,0.3)] transition hover:scale-[1.03] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF6B00]"
          >
            View event
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    </motion.article>
  );
}
