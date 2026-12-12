import { Bell, Calendar, CheckCircle2, Mail, Ticket } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { useWishlist } from "../../context/WishlistContext";
import {
  cancelWaitlistEntry,
  joinEventWaitlist,
  listMyWaitlist,
} from "../../services/waitlistService";
import type { Event, EventSeatsResponse, WaitlistEntryData } from "../../types/domain";
import { formatEventDate } from "../../utils/format";
import { WaitlistStatus } from "./WaitlistStatus";

const DEFAULT_SECTIONS = ["VIP", "Premium", "General"];

export function WaitlistForm({
  event,
  seatMap,
  initialSection = "Any",
}: {
  event: Event;
  seatMap?: EventSeatsResponse | null;
  initialSection?: string;
}) {
  const { user, token } = useAuth();
  const { isWaitlisted, joinWaitlist: joinLocalAlert, leaveWaitlist } =
    useWishlist();

  const [preferredSection, setPreferredSection] = useState(initialSection);
  const [ticketQuantity, setTicketQuantity] = useState(1);
  const [guestEmail, setGuestEmail] = useState(user?.email ?? "");
  const [myEntries, setMyEntries] = useState<WaitlistEntryData[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    setPreferredSection(initialSection);
  }, [initialSection]);

  useEffect(() => {
    if (user?.email) {
      setGuestEmail(user.email);
    }
  }, [user?.email]);

  useEffect(() => {
    if (!token || !user) {
      setMyEntries([]);
      return;
    }
    let active = true;
    listMyWaitlist(token)
      .then((rows) => {
        if (!active) return;
        setMyEntries(rows.filter((r) => r.eventId === event.id));
      })
      .catch(() => {
        // Offline / unmocked unit tests ignore silently
      });
    return () => {
      active = false;
    };
  }, [token, user, event.id]);

  const localWaitlisted = isWaitlisted(event.id);
  const soldOut = event.availableSeats <= 0;

  const sectionOptions: Array<{ value: string; label: string }> = [
    { value: "Any", label: "Any available section" },
    ...(seatMap && seatMap.sections.length > 0
      ? seatMap.sections.map((sec) => ({
          value: sec.zoneType,
          label:
            sec.availableCount <= 0
              ? `${sec.zoneType} (Sold Out)`
              : `${sec.zoneType} (${sec.availableCount} left)`,
        }))
      : DEFAULT_SECTIONS.map((zone) => ({ value: zone, label: zone }))),
  ];

  const handleBackendJoin = async (e: FormEvent) => {
    e.preventDefault();
    if (!token || !user) return;
    setSubmitting(true);
    setSuccessMessage(null);
    setErrorMessage(null);
    try {
      const created = await joinEventWaitlist(
        event.id,
        { preferredSection, ticketQuantity },
        token
      );
      setMyEntries((prev) => [created, ...prev.filter((p) => p.id !== created.id)]);
      setSuccessMessage(
        created.message || `You have joined the waitlist for ${event.name}.`
      );
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Could not join the waitlist."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleBackendCancel = async (entryId: string) => {
    if (!token) return;
    setErrorMessage(null);
    try {
      await cancelWaitlistEntry(entryId, token);
      setMyEntries((prev) =>
        prev.map((item) =>
          item.id === entryId ? { ...item, status: "cancelled" } : item
        )
      );
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Could not cancel waitlist entry."
      );
    }
  };

  const handleGuestSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!guestEmail.trim()) return;
    joinLocalAlert({
      eventId: event.id,
      eventName: event.name,
      email: guestEmail.trim(),
    });
  };

  const activeEntries = myEntries.filter(
    (item) => item.status === "waiting" || item.status === "notified"
  );

  if (!token || !user) {
    return (
      <div className="rounded-2xl border border-[#8B5CF6]/40 bg-[#8B5CF6]/10 p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Bell className="h-4 w-4 text-[#EC4899]" />
            <div>
              <p className="font-display text-sm font-bold text-[#F8FAFC]">
                {localWaitlisted
                  ? "Waitlist notification active"
                  : soldOut
                    ? `Sold out? Join the waitlist for ${event.name}`
                    : "Track seat openings & availability"}
              </p>
              <p className="text-xs text-slate-300">
                {localWaitlisted
                  ? "You'll see instant alerts in Evently whenever seats are added or released."
                  : "Get alerted right in the navigation bell if cancelled seats reopen."}
              </p>
            </div>
          </div>

          {localWaitlisted ? (
            <button
              type="button"
              onClick={() => leaveWaitlist(event.id)}
              className="rounded-xl border border-slate-600 bg-[#0B0F1A] px-3 py-1.5 text-xs font-medium text-slate-300 hover:text-white"
            >
              Remove alert
            </button>
          ) : (
            <Link
              to="/login"
              className="text-xs font-semibold text-[#F9A8D4] underline decoration-[#EC4899]/50 hover:text-white"
            >
              Sign in for FIFO priority waitlist
            </Link>
          )}
        </div>

        {!localWaitlisted ? (
          <form onSubmit={handleGuestSubmit} className="mt-3 flex flex-wrap gap-2">
            <input
              type="email"
              required
              value={guestEmail}
              onChange={(e) => setGuestEmail(e.target.value)}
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
    );
  }

  return (
    <div
      id="smart-waitlist-panel"
      className="space-y-4 rounded-2xl border border-[#8B5CF6]/40 bg-[#8B5CF6]/10 p-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <Bell className="h-4 w-4 text-[#EC4899]" />
            <h3 className="font-display text-base font-bold text-[#F8FAFC]">
              Smart Priority Waitlist
            </h3>
          </div>
          <p className="mt-1 text-xs text-slate-300">
            FIFO queue with an exclusive 15-minute booking alert window when matching seats reopen.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-300">
          <span className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-[#0B0F1A] px-2.5 py-1">
            <Calendar className="h-3 w-3 text-[#EC4899]" />
            {formatEventDate(event.startsAt)}
          </span>
          <span className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-[#0B0F1A] px-2.5 py-1">
            <Mail className="h-3 w-3 text-[#8B5CF6]" />
            {user.email}
          </span>
        </div>
      </div>

      {successMessage ? (
        <div
          role="status"
          className="flex items-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-950/60 px-3.5 py-2.5 text-xs font-medium text-emerald-200"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
          {successMessage}
        </div>
      ) : null}

      {errorMessage ? (
        <div
          role="alert"
          className="rounded-xl border border-red-500/40 bg-red-950/60 px-3.5 py-2.5 text-xs font-medium text-red-200"
        >
          {errorMessage}
        </div>
      ) : null}

      {activeEntries.length > 0 ? (
        <div className="space-y-2.5">
          {activeEntries.map((entry) => (
            <div
              key={entry.id}
              className="rounded-xl border border-slate-700/80 bg-[#0B0F1A]/85 p-3.5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="font-bold text-[#F8FAFC]">
                    {event.name}
                  </span>
                  <span className="rounded-full border border-slate-700 px-2 py-0.5 text-[11px] text-slate-300">
                    {entry.preferredSection} • {entry.ticketQuantity}{" "}
                    {entry.ticketQuantity === 1 ? "ticket" : "tickets"}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  {entry.status === "notified" ? (
                    <Link
                      to={`/checkout/${event.id}`}
                      className="neon-gradient-btn rounded-lg px-3 py-1 text-[11px] font-bold text-white"
                    >
                      Book Now
                    </Link>
                  ) : null}
                  <button
                    type="button"
                    onClick={() => handleBackendCancel(entry.id)}
                    className="rounded-lg border border-slate-700 px-2.5 py-1 text-[11px] font-medium text-slate-300 hover:border-red-500/50 hover:text-red-300"
                  >
                    Leave Waitlist
                  </button>
                </div>
              </div>
              <div className="mt-2">
                <WaitlistStatus
                  status={entry.status}
                  expiresAt={entry.expiresAt}
                />
              </div>
            </div>
          ))}
        </div>
      ) : null}

      <form
        onSubmit={handleBackendJoin}
        className="grid grid-cols-1 gap-3 sm:grid-cols-[1fr_130px_auto]"
      >
        <label className="block">
          <span className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Preferred Section
          </span>
          <select
            aria-label="Preferred seating section"
            value={preferredSection}
            onChange={(e) => setPreferredSection(e.target.value)}
            className="w-full rounded-xl border border-slate-700 bg-[#0B0F1A] px-3 py-2 text-xs font-medium text-[#F8FAFC] focus:border-[#8B5CF6] focus:outline-none"
          >
            {sectionOptions.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </label>

        <label className="block">
          <span className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Tickets (Max 4)
          </span>
          <select
            aria-label="Desired ticket quantity"
            value={ticketQuantity}
            onChange={(e) => setTicketQuantity(Number(e.target.value))}
            className="w-full rounded-xl border border-slate-700 bg-[#0B0F1A] px-3 py-2 text-xs font-medium text-[#F8FAFC] focus:border-[#8B5CF6] focus:outline-none"
          >
            {[1, 2, 3, 4].map((num) => (
              <option key={num} value={num}>
                {num} {num === 1 ? "Ticket" : "Tickets"}
              </option>
            ))}
          </select>
        </label>

        <div className="flex items-end">
          <button
            type="submit"
            disabled={submitting}
            className="neon-gradient-btn inline-flex w-full items-center justify-center gap-1.5 rounded-xl px-5 py-2.5 text-xs font-bold text-white shadow transition disabled:opacity-50 sm:w-auto"
          >
            <Ticket className="h-3.5 w-3.5" />
            {submitting ? "Joining..." : "Join Waitlist"}
          </button>
        </div>
      </form>
    </div>
  );
}
