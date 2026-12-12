import { motion } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  Bell,
  Calendar,
  CalendarPlus,
  Check,
  Flame,
  Heart,
  MapPin,
  Share2,
  Sparkles,
  Tag,
  Ticket,
} from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ErrorState, LoadingState } from "../components/common/StatusStates";
import { AvailabilityLabel } from "../components/events/AvailabilityLabel";
import { EventCountdown } from "../components/events/EventCountdown";
import { EventPoster } from "../components/events/EventPoster";
import { SeatAvailabilityIndicator } from "../components/events/SeatAvailabilityIndicator";
import { WaitlistForm } from "../components/waitlist/WaitlistForm";
import { useAuth } from "../context/AuthContext";
import { useWishlist } from "../context/WishlistContext";
import { getEventById, getEventSeats } from "../services/eventService";
import type { Event, EventSeatsResponse } from "../types/domain";
import { formatCurrency, formatEventDate, isEventStarted } from "../utils/format";
import {
  buildGoogleCalendarUrl,
  downloadEventCalendarIcs,
  isTrendingEvent,
} from "../utils/recommendations";

export function EventDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { token } = useAuth();
  const { isWishlisted, toggleWishlist, isWaitlisted } = useWishlist();

  const [event, setEvent] = useState<Event | null>(null);
  const [seatMap, setSeatMap] = useState<EventSeatsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [copiedShare, setCopiedShare] = useState(false);
  const [waitlistOpen, setWaitlistOpen] = useState(false);
  const [preferredSection, setPreferredSection] = useState("Any");

  useEffect(() => {
    if (!id) return;
    let active = true;
    setLoading(true);
    setError(null);

    Promise.all([
      getEventById(id),
      getEventSeats(id, token ?? undefined).catch(() => null),
    ])
      .then(([data, seatsData]) => {
        if (active) {
          setEvent(data);
          setSeatMap(seatsData && seatsData.seats.length > 0 ? seatsData : null);
        }
      })
      .catch((err) => {
        if (active) {
          setError(err instanceof Error ? err.message : "Could not load event");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [id, token]);

  if (loading) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
        <LoadingState message="Loading event details..." />
      </div>
    );
  }

  if (error || !event) {
    return (
      <div className="mx-auto max-w-5xl space-y-4 px-4 py-10 sm:px-6">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#746347] hover:text-[#743014]"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to events
        </Link>
        <ErrorState message={error ?? "Event not found"} />
      </div>
    );
  }

  const started = isEventStarted(event.startsAt);
  const soldOut = event.availableSeats <= 0;
  const soldOutSections = seatMap
    ? seatMap.sections.filter((sec) => sec.availableCount <= 0)
    : [];
  const bookingDisabled = started || soldOut;
  const saved = isWishlisted(event.id);
  const waitlisted = isWaitlisted(event.id);
  const trending = isTrendingEvent(event);

  const handleShare = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopiedShare(true);
      window.setTimeout(() => setCopiedShare(false), 2000);
    } catch {
      setCopiedShare(true);
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#746347] transition hover:text-[#743014]"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to all events
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => toggleWishlist(event.id)}
            aria-pressed={saved}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
              saved
                ? "border-[#84592B]/60 bg-[#84592B]/15 text-[#442D1C]"
                : "border-[#D7C5A5] bg-[#E8D1A7] text-[#442D1C] hover:border-[#84592B]/50"
            }`}
          >
            <Heart className={`h-3.5 w-3.5 ${saved ? "fill-[#84592B] text-[#84592B]" : ""}`} />
            {saved ? "Saved" : "Save"}
          </button>

          <button
            type="button"
            onClick={() => downloadEventCalendarIcs(event)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#D7C5A5] bg-[#E8D1A7] px-3 py-1.5 text-xs font-semibold text-[#442D1C] transition hover:border-[#9D9167]/60 hover:text-[#743014]"
          >
            <CalendarPlus className="h-3.5 w-3.5 text-[#9D9167]" />
            Add to Calendar
          </button>

          <a
            href={buildGoogleCalendarUrl(event)}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 rounded-xl border border-[#D7C5A5] bg-[#E8D1A7] px-3 py-1.5 text-xs font-medium text-[#442D1C] transition hover:border-[#84592B] hover:text-[#743014]"
          >
            Google Cal
          </a>

          <button
            type="button"
            onClick={handleShare}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#D7C5A5] bg-[#E8D1A7] px-3 py-1.5 text-xs font-medium text-[#442D1C] transition hover:border-[#84592B] hover:text-[#743014]"
          >
            {copiedShare ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-700" />
                Copied link
              </>
            ) : (
              <>
                <Share2 className="h-3.5 w-3.5" />
                Share
              </>
            )}
          </button>
        </div>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25 }}
        className="mt-6 overflow-hidden rounded-3xl border border-[#D7C5A5] bg-[#FFF9EF]/95 shadow-2xl"
      >
        {/* Cinematic Cover Hero Image */}
        <div className="relative h-64 w-full overflow-hidden sm:h-80">
          <EventPoster
            posterUrl={event.posterUrl}
            name={event.name}
            category={event.category}
            eventCode={event.eventCode}
            className="h-full w-full"
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#E8D1A7] via-[#E8D1A7]/70 to-[#442D1C]/20" />

          <div className="absolute inset-x-6 bottom-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-[#743014] px-3 py-1 text-xs font-bold text-white shadow">
                  {event.category}
                </span>
                <AvailabilityLabel
                  availableSeats={event.availableSeats}
                  startsAt={event.startsAt}
                />
                {trending ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#84592B]/25 px-3 py-1 text-xs font-semibold text-[#442D1C] backdrop-blur">
                    <Flame className="h-3.5 w-3.5 text-[#84592B]" />
                    Trending
                  </span>
                ) : null}
              </div>

              <h1 className="mt-3 font-display text-3xl font-extrabold tracking-tight text-[#442D1C] sm:text-4xl">
                {event.name}
              </h1>
            </div>

            {!started ? (
              <div className="shrink-0">
                <EventCountdown startsAt={event.startsAt} variant="blocks" />
              </div>
            ) : null}
          </div>
        </div>

        {/* Event Information Body */}
        <div className="space-y-6 p-6 sm:p-8">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="flex items-center gap-3 rounded-2xl border border-[#D7C5A5] bg-[#F5EDDD]/80 p-4">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#743014]/15 text-[#743014]">
                <MapPin className="h-5 w-5" />
              </span>
              <div className="min-w-0">
                <span className="block text-[11px] uppercase tracking-wider text-[#746347]">
                  Venue
                </span>
                <span className="block truncate font-semibold text-[#442D1C]">
                  {event.venue}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-3 rounded-2xl border border-[#D7C5A5] bg-[#F5EDDD]/80 p-4">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#84592B]/15 text-[#84592B]">
                <Calendar className="h-5 w-5" />
              </span>
              <div className="min-w-0">
                <span className="block text-[11px] uppercase tracking-wider text-[#746347]">
                  Date &amp; Time
                </span>
                <span className="block truncate font-semibold text-[#442D1C]">
                  {formatEventDate(event.startsAt)}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-3 rounded-2xl border border-[#D7C5A5] bg-[#F5EDDD]/80 p-4">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#9D9167]/15 text-[#9D9167]">
                <Tag className="h-5 w-5" />
              </span>
              <div className="min-w-0">
                <span className="block text-[11px] uppercase tracking-wider text-[#746347]">
                  Event Code
                </span>
                <span className="block font-mono text-sm font-bold text-[#442D1C]">
                  {event.eventCode}
                </span>
              </div>
            </div>
          </div>

          {event.description ? (
            <p className="text-sm leading-relaxed text-[#442D1C] sm:text-base">
              {event.description}
            </p>
          ) : null}

          <SeatAvailabilityIndicator
            availableSeats={seatMap?.availableSeats ?? event.availableSeats}
            totalSeats={seatMap?.totalSeats}
            sections={seatMap?.sections}
          />

          {soldOutSections.length > 0 && !soldOut && !started ? (
            <div className="flex flex-wrap items-center gap-2 text-xs text-amber-900">
              <span className="font-semibold">Sold-out sections:</span>
              {soldOutSections.map((sec) => (
                <button
                  key={sec.id}
                  type="button"
                  onClick={() => {
                    setPreferredSection(sec.zoneType);
                    setWaitlistOpen(true);
                  }}
                  className="rounded-lg border border-amber-500/40 bg-amber-500/10 px-2.5 py-1 font-semibold text-amber-900 transition hover:bg-amber-500/20"
                >
                  Join {sec.zoneType} Waitlist
                </button>
              ))}
            </div>
          ) : null}

          {/* Smart Waitlist Form (prominent when event/section is sold out or opened via alert trigger) */}
          {(soldOut || soldOutSections.length > 0 || waitlistOpen || waitlisted) &&
          !started ? (
            <WaitlistForm
              event={event}
              seatMap={seatMap}
              initialSection={
                preferredSection === "Any" && !soldOut && soldOutSections.length > 0
                  ? soldOutSections[0].zoneType
                  : preferredSection
              }
            />
          ) : null}

          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[#D7C5A5] pt-6">
            <div>
              <span className="block text-xs font-medium uppercase tracking-wider text-[#746347]">
                {seatMap ? "Starting ticket price" : "Ticket price"}
              </span>
              <div className="mt-0.5 flex items-baseline gap-2.5">
                <span className="font-display text-3xl font-extrabold text-[#442D1C]">
                  {formatCurrency(event.ticketPrice)}
                </span>
                {seatMap ? (
                  <span className="inline-flex items-center gap-1 text-xs font-medium text-[#743014]">
                    <Sparkles className="h-3.5 w-3.5 text-[#743014]" />
                    2D &amp; 3D Interactive Auditorium
                  </span>
                ) : null}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {!soldOut && !started && !waitlistOpen && !waitlisted ? (
                <button
                  type="button"
                  onClick={() => setWaitlistOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#D7C5A5] bg-[#E8D1A7] px-4 py-3 text-xs font-semibold text-[#442D1C] transition hover:border-[#9D9167]/60 hover:text-[#743014]"
                >
                  <Bell className="h-3.5 w-3.5 text-[#9D9167]" />
                  Seat Alert
                </button>
              ) : null}

              <button
                type="button"
                disabled={bookingDisabled}
                onClick={() => navigate(`/checkout/${event.id}`)}
                className="neon-gradient-btn inline-flex items-center gap-2 rounded-2xl px-7 py-3.5 text-sm font-bold text-white shadow-[0_0_28px_rgba(255,107,0,0.4)] transition hover:scale-[1.02] disabled:cursor-not-allowed disabled:bg-none disabled:bg-[#E8D1A7] disabled:text-[#746347] disabled:shadow-none"
              >
                <Ticket className="h-4 w-4" />
                {started
                  ? "Event Started"
                  : soldOut
                    ? "Sold Out"
                    : seatMap
                      ? "Select Seats & Book"
                      : "Book Tickets"}
                {!bookingDisabled ? <ArrowRight className="h-4 w-4" /> : null}
              </button>
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
