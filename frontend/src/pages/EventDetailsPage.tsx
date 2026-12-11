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
import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ErrorState, LoadingState } from "../components/common/StatusStates";
import { AvailabilityLabel } from "../components/events/AvailabilityLabel";
import { EventCountdown } from "../components/events/EventCountdown";
import { EventPoster } from "../components/events/EventPoster";
import { SeatAvailabilityIndicator } from "../components/events/SeatAvailabilityIndicator";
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
  const { user } = useAuth();
  const {
    isWishlisted,
    toggleWishlist,
    isWaitlisted,
    joinWaitlist,
    leaveWaitlist,
  } = useWishlist();

  const [event, setEvent] = useState<Event | null>(null);
  const [seatMap, setSeatMap] = useState<EventSeatsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [copiedShare, setCopiedShare] = useState(false);
  const [waitlistEmail, setWaitlistEmail] = useState(user?.email ?? "");
  const [waitlistOpen, setWaitlistOpen] = useState(false);

  useEffect(() => {
    if (user?.email) {
      setWaitlistEmail(user.email);
    }
  }, [user?.email]);

  useEffect(() => {
    if (!id) return;
    let active = true;
    setLoading(true);
    setError(null);

    Promise.all([getEventById(id), getEventSeats(id).catch(() => null)])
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
  }, [id]);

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
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-400 hover:text-white"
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

  const handleJoinWaitlist = (e: FormEvent) => {
    e.preventDefault();
    if (!waitlistEmail.trim()) return;
    joinWaitlist({
      eventId: event.id,
      eventName: event.name,
      email: waitlistEmail,
    });
    setWaitlistOpen(false);
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-400 transition hover:text-white"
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
                ? "border-[#EC4899]/60 bg-[#EC4899]/15 text-pink-200"
                : "border-slate-700 bg-[#1E293B] text-slate-200 hover:border-[#EC4899]/50"
            }`}
          >
            <Heart className={`h-3.5 w-3.5 ${saved ? "fill-[#EC4899] text-[#EC4899]" : ""}`} />
            {saved ? "Saved" : "Save"}
          </button>

          <button
            type="button"
            onClick={() => downloadEventCalendarIcs(event)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-[#1E293B] px-3 py-1.5 text-xs font-semibold text-slate-200 transition hover:border-[#8B5CF6]/60 hover:text-white"
          >
            <CalendarPlus className="h-3.5 w-3.5 text-[#8B5CF6]" />
            Add to Calendar
          </button>

          <a
            href={buildGoogleCalendarUrl(event)}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 rounded-xl border border-slate-700 bg-[#1E293B] px-3 py-1.5 text-xs font-medium text-slate-300 transition hover:border-slate-500 hover:text-white"
          >
            Google Cal
          </a>

          <button
            type="button"
            onClick={handleShare}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-[#1E293B] px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:border-slate-500 hover:text-white"
          >
            {copiedShare ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-400" />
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
        className="mt-6 overflow-hidden rounded-3xl border border-slate-700/70 bg-[#111827]/95 shadow-2xl"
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
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#111827] via-[#111827]/55 to-[#0B0F1A]/40" />

          <div className="absolute inset-x-6 bottom-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-[#FF6B00] px-3 py-1 text-xs font-bold text-white shadow">
                  {event.category}
                </span>
                <AvailabilityLabel
                  availableSeats={event.availableSeats}
                  startsAt={event.startsAt}
                />
                {trending ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#EC4899]/25 px-3 py-1 text-xs font-semibold text-pink-200 backdrop-blur">
                    <Flame className="h-3.5 w-3.5 text-[#EC4899]" />
                    Trending
                  </span>
                ) : null}
              </div>

              <h1 className="mt-3 font-display text-3xl font-extrabold tracking-tight text-[#F8FAFC] sm:text-4xl">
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
            <div className="flex items-center gap-3 rounded-2xl border border-slate-800 bg-[#0B0F1A]/80 p-4">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#FF6B00]/15 text-[#FF6B00]">
                <MapPin className="h-5 w-5" />
              </span>
              <div className="min-w-0">
                <span className="block text-[11px] uppercase tracking-wider text-slate-400">
                  Venue
                </span>
                <span className="block truncate font-semibold text-[#F8FAFC]">
                  {event.venue}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-3 rounded-2xl border border-slate-800 bg-[#0B0F1A]/80 p-4">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EC4899]/15 text-[#EC4899]">
                <Calendar className="h-5 w-5" />
              </span>
              <div className="min-w-0">
                <span className="block text-[11px] uppercase tracking-wider text-slate-400">
                  Date &amp; Time
                </span>
                <span className="block truncate font-semibold text-[#F8FAFC]">
                  {formatEventDate(event.startsAt)}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-3 rounded-2xl border border-slate-800 bg-[#0B0F1A]/80 p-4">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#8B5CF6]/15 text-[#8B5CF6]">
                <Tag className="h-5 w-5" />
              </span>
              <div className="min-w-0">
                <span className="block text-[11px] uppercase tracking-wider text-slate-400">
                  Event Code
                </span>
                <span className="block font-mono text-sm font-bold text-[#F8FAFC]">
                  {event.eventCode}
                </span>
              </div>
            </div>
          </div>

          {event.description ? (
            <p className="text-sm leading-relaxed text-slate-300 sm:text-base">
              {event.description}
            </p>
          ) : null}

          <SeatAvailabilityIndicator
            availableSeats={seatMap?.availableSeats ?? event.availableSeats}
            totalSeats={seatMap?.totalSeats}
            sections={seatMap?.sections}
          />

          {/* Waitlist Alert Card (prominent when sold out, optional alert trigger otherwise) */}
          {(soldOut || waitlistOpen || waitlisted) && !started ? (
            <div className="rounded-2xl border border-[#8B5CF6]/40 bg-[#8B5CF6]/10 p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <Bell className="h-4 w-4 text-[#EC4899]" />
                  <div>
                    <p className="font-display text-sm font-bold text-[#F8FAFC]">
                      {waitlisted
                        ? "Waitlist notification active"
                        : soldOut
                          ? "Sold out? Join the seat-release waitlist"
                          : "Track seat openings & availability"}
                    </p>
                    <p className="text-xs text-slate-300">
                      {waitlisted
                        ? "You'll see instant alerts in Evently whenever seats are added or released."
                        : "Get alerted right in the navigation bell if cancelled seats reopen."}
                    </p>
                  </div>
                </div>
                {waitlisted ? (
                  <button
                    type="button"
                    onClick={() => leaveWaitlist(event.id)}
                    className="rounded-xl border border-slate-600 bg-[#0B0F1A] px-3 py-1.5 text-xs font-medium text-slate-300 hover:text-white"
                  >
                    Remove alert
                  </button>
                ) : null}
              </div>

              {!waitlisted ? (
                <form
                  onSubmit={handleJoinWaitlist}
                  className="mt-3 flex flex-wrap gap-2"
                >
                  <input
                    type="email"
                    required
                    value={waitlistEmail}
                    onChange={(e) => setWaitlistEmail(e.target.value)}
                    placeholder="you@example.com"
                    aria-label="Waitlist notification email"
                    className="min-w-[220px] flex-1 rounded-xl border border-slate-700 bg-[#0B0F1A] px-3.5 py-2 text-sm text-[#F8FAFC] placeholder:text-slate-500 focus:border-[#8B5CF6] focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="rounded-xl bg-[#8B5CF6] px-4 py-2 text-xs font-bold text-white transition hover:bg-violet-500"
                  >
                    Notify Me
                  </button>
                </form>
              ) : null}
            </div>
          ) : null}

          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-800 pt-6">
            <div>
              <span className="block text-xs font-medium uppercase tracking-wider text-slate-400">
                {seatMap ? "Starting ticket price" : "Ticket price"}
              </span>
              <div className="mt-0.5 flex items-baseline gap-2.5">
                <span className="font-display text-3xl font-extrabold text-[#F8FAFC]">
                  {formatCurrency(event.ticketPrice)}
                </span>
                {seatMap ? (
                  <span className="inline-flex items-center gap-1 text-xs font-medium text-violet-300">
                    <Sparkles className="h-3.5 w-3.5 text-[#FF6B00]" />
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
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-[#1E293B] px-4 py-3 text-xs font-semibold text-slate-200 transition hover:border-[#8B5CF6]/60 hover:text-white"
                >
                  <Bell className="h-3.5 w-3.5 text-[#8B5CF6]" />
                  Seat Alert
                </button>
              ) : null}

              <button
                type="button"
                disabled={bookingDisabled}
                onClick={() => navigate(`/checkout/${event.id}`)}
                className="neon-gradient-btn inline-flex items-center gap-2 rounded-2xl px-7 py-3.5 text-sm font-bold text-white shadow-[0_0_28px_rgba(255,107,0,0.4)] transition hover:scale-[1.02] disabled:cursor-not-allowed disabled:bg-none disabled:bg-slate-800 disabled:text-slate-500 disabled:shadow-none"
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
