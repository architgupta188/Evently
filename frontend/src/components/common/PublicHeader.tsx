import {
  ArrowRight,
  Bell,
  Check,
  Heart,
  Menu,
  Ticket,
  Trash2,
  X,
} from "lucide-react";
import { startTransition, useCallback, useEffect, useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { useWishlist } from "../../context/WishlistContext";
import { listUpcomingEvents } from "../../services/eventService";
import {
  cancelWaitlistEntry,
  listMyNotifications,
  listMyWaitlist,
  markNotificationRead,
} from "../../services/waitlistService";
import type { Event, NotificationItem, WaitlistEntryData } from "../../types/domain";

const navLinkClass = ({ isActive }: { isActive: boolean }) =>
  `text-sm font-medium transition ${
    isActive ? "text-[#FF6B00]" : "text-slate-300 hover:text-white"
  }`;

export function PublicHeader() {
  const { user, token, logout } = useAuth();
  const { wishlistIds, waitlistEntries, leaveWaitlist } = useWishlist();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const [alertsOpen, setAlertsOpen] = useState(false);
  const [liveEvents, setLiveEvents] = useState<Event[]>([]);
  const [serverWaitlist, setServerWaitlist] = useState<WaitlistEntryData[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);

  const loadAlerts = useCallback(async () => {
    if (!token || !user) {
      setServerWaitlist([]);
      setNotifications([]);
      return;
    }
    try {
      const [wlRows, notifRows] = await Promise.all([
        listMyWaitlist(token),
        listMyNotifications(token),
      ]);
      setServerWaitlist(
        wlRows.filter((w) => w.status === "waiting" || w.status === "notified")
      );
      setNotifications(notifRows);
    } catch {
      // Offline / unmocked unit tests ignore silently
    }
  }, [token, user]);

  useEffect(() => {
    void loadAlerts();
  }, [loadAlerts]);

  useEffect(() => {
    if (!alertsOpen) return;
    if (token && user) {
      void loadAlerts();
    }
    if (waitlistEntries.length === 0) return;
    let active = true;
    listUpcomingEvents()
      .then((rows) => {
        if (active) setLiveEvents(rows);
      })
      .catch(() => null);
    return () => {
      active = false;
    };
  }, [alertsOpen, token, user, loadAlerts, waitlistEntries.length]);

  const handleMarkRead = async (notifId: string) => {
    if (!token) return;
    try {
      const updated = await markNotificationRead(notifId, token);
      setNotifications((prev) =>
        prev.map((n) => (n.id === notifId ? updated : n))
      );
    } catch {
      // Ignore network errors cleanly
    }
  };

  const handleLeaveServerWaitlist = async (entryId: string) => {
    if (!token) return;
    try {
      await cancelWaitlistEntry(entryId, token);
      setServerWaitlist((prev) => prev.filter((item) => item.id !== entryId));
    } catch {
      // Ignore network errors cleanly
    }
  };

  const handleLogout = () => {
    setMenuOpen(false);
    setAlertsOpen(false);
    navigate("/", { replace: true });
    startTransition(() => {
      logout();
    });
  };

  const eventById = new Map(liveEvents.map((e) => [e.id, e]));

  return (
    <header className="sticky top-0 z-30 border-b border-slate-800/80 bg-[#0B0F1A]/85 backdrop-blur-xl">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
        <Link
          to="/"
          className="inline-flex items-center gap-2.5 font-display text-xl font-extrabold tracking-tight text-[#F8FAFC] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF6B00]"
        >
          <span className="neon-gradient-btn flex h-8 w-8 items-center justify-center rounded-xl text-white shadow-[0_0_20px_rgba(255,107,0,0.45)]">
            <Ticket className="h-4 w-4" />
          </span>
          <span>
            Event<span className="text-[#FF6B00]">ly</span>
          </span>
        </Link>

        <nav className="hidden items-center gap-6 md:flex" aria-label="Primary">
          <NavLink to="/" end className={navLinkClass}>
            Discover
          </NavLink>
          <Link
            to="/#concerts-section"
            className="text-sm font-medium text-slate-300 transition hover:text-white"
          >
            Live Concerts
          </Link>
          <Link
            to="/#comedy-section"
            className="text-sm font-medium text-slate-300 transition hover:text-white"
          >
            Stand-up
          </Link>
          {user ? (
            <NavLink to="/my-bookings" className={navLinkClass}>
              My Bookings
            </NavLink>
          ) : null}
          {user?.role === "admin" ? (
            <NavLink to="/admin" className={navLinkClass}>
              Admin Dashboard
            </NavLink>
          ) : null}
        </nav>

        <div className="hidden items-center gap-2.5 md:flex">
          <Link
            to="/?saved=1"
            aria-label={`Saved wishlist events (${wishlistIds.length})`}
            className="relative inline-flex items-center gap-1.5 rounded-xl border border-slate-700/80 bg-[#1E293B]/70 px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:border-[#EC4899]/60 hover:text-white"
          >
            <Heart
              className={`h-3.5 w-3.5 ${
                wishlistIds.length > 0
                  ? "fill-[#EC4899] text-[#EC4899]"
                  : "text-slate-300"
              }`}
            />
            <span>Saved</span>
            {wishlistIds.length > 0 ? (
              <span className="rounded-full bg-[#EC4899]/20 px-1.5 py-0.5 text-[10px] font-bold text-[#F9A8D4]">
                {wishlistIds.length}
              </span>
            ) : null}
          </Link>

          <div className="relative">
            {(() => {
              const unreadCount = notifications.filter((n) => !n.isRead).length;
              const hasBadge =
                unreadCount > 0 ||
                serverWaitlist.length > 0 ||
                waitlistEntries.length > 0;
              return (
                <button
                  type="button"
                  onClick={() => setAlertsOpen((prev) => !prev)}
                  aria-label="Waitlist alerts"
                  className="relative flex h-9 w-9 items-center justify-center rounded-xl border border-slate-700/80 bg-[#1E293B]/70 text-slate-300 transition hover:border-[#8B5CF6]/60 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF6B00]"
                >
                  <Bell className="h-4 w-4" />
                  {hasBadge ? (
                    unreadCount > 0 ? (
                      <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#FF6B00] px-1 text-[10px] font-bold text-white">
                        {unreadCount}
                      </span>
                    ) : (
                      <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-[#FF6B00]" />
                    )
                  ) : null}
                </button>
              );
            })()}

            {alertsOpen ? (
              <div
                role="region"
                aria-label="Waitlist notifications"
                className="absolute right-0 mt-2 w-80 sm:w-96 rounded-2xl border border-slate-700/80 bg-[#111827]/95 p-4 shadow-2xl backdrop-blur-xl"
              >
                <div className="flex items-center justify-between border-b border-slate-800 pb-2.5">
                  <p className="font-display text-sm font-bold text-[#F8FAFC]">
                    Waitlist &amp; Seat Alerts
                  </p>
                  <div className="flex items-center gap-2">
                    {user ? (
                      <Link
                        to="/my-bookings#waitlist"
                        onClick={() => setAlertsOpen(false)}
                        className="text-[11px] font-semibold text-[#FF6B00] hover:text-white"
                      >
                        Dashboard
                      </Link>
                    ) : null}
                    <button
                      type="button"
                      onClick={() => setAlertsOpen(false)}
                      className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
                      aria-label="Close alerts"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                {notifications.length === 0 &&
                serverWaitlist.length === 0 &&
                waitlistEntries.length === 0 ? (
                  <p className="py-5 text-center text-xs text-slate-400">
                    No active waitlist alerts yet. Subscribe on any sold-out event or section to track openings.
                  </p>
                ) : (
                  <div className="mt-3 max-h-80 space-y-3 overflow-y-auto pr-1">
                    {notifications.length > 0 ? (
                      <ul className="space-y-2">
                        {notifications.map((notif) => (
                          <li
                            key={notif.id}
                            className={`rounded-xl border p-3 text-xs ${
                              notif.isRead
                                ? "border-slate-800 bg-[#0B0F1A]/60 text-slate-300"
                                : "border-emerald-500/45 bg-emerald-950/35 text-slate-100"
                            }`}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <p className="font-semibold text-[#F8FAFC]">
                                {notif.title}
                              </p>
                              {!notif.isRead ? (
                                <button
                                  type="button"
                                  onClick={() => handleMarkRead(notif.id)}
                                  aria-label={`Mark notification read`}
                                  className="inline-flex items-center gap-0.5 rounded bg-emerald-500/20 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-300 hover:bg-emerald-500/30"
                                >
                                  <Check className="h-3 w-3" />
                                  Read
                                </button>
                              ) : null}
                            </div>
                            <p className="mt-1 text-[11px] text-slate-300">
                              {notif.message}
                            </p>
                            {notif.eventId ? (
                              <Link
                                to={`/checkout/${notif.eventId}`}
                                onClick={() => setAlertsOpen(false)}
                                className="mt-2 inline-flex items-center gap-1 text-[11px] font-bold text-[#FF6B00] hover:underline"
                              >
                                Confirm seats now
                                <ArrowRight className="h-3 w-3" />
                              </Link>
                            ) : null}
                          </li>
                        ))}
                      </ul>
                    ) : null}

                    {serverWaitlist.length > 0 ? (
                      <ul className="space-y-2">
                        {serverWaitlist.map((entry) => (
                          <li
                            key={entry.id}
                            className="rounded-xl border border-slate-800 bg-[#0B0F1A]/85 p-3 text-xs"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <Link
                                to={`/events/${entry.eventId}`}
                                onClick={() => setAlertsOpen(false)}
                                className="font-semibold text-[#F8FAFC] hover:text-[#FF6B00]"
                              >
                                {entry.eventName}
                              </Link>
                              <button
                                type="button"
                                onClick={() => handleLeaveServerWaitlist(entry.id)}
                                aria-label={`Leave waitlist for ${entry.eventName}`}
                                className="text-slate-500 hover:text-red-400"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                            <p className="mt-1 text-[11px] text-slate-400">
                              {entry.preferredSection} • {entry.ticketQuantity}{" "}
                              {entry.ticketQuantity === 1 ? "ticket" : "tickets"} •{" "}
                              <span
                                className={
                                  entry.status === "notified"
                                    ? "font-bold text-emerald-400"
                                    : "text-violet-300"
                                }
                              >
                                {entry.status === "notified"
                                  ? "Seats Open — Book Now"
                                  : "Waiting (FIFO)"}
                              </span>
                            </p>
                          </li>
                        ))}
                      </ul>
                    ) : null}

                    {waitlistEntries.length > 0 ? (
                      <ul className="space-y-2">
                        {waitlistEntries.map((entry) => {
                          const live = eventById.get(entry.eventId);
                          const seatsOpen = live && live.availableSeats > 0;
                          return (
                            <li
                              key={entry.eventId}
                              className="rounded-xl border border-slate-800 bg-[#0B0F1A]/80 p-3 text-xs"
                            >
                              <div className="flex items-start justify-between gap-2">
                                <Link
                                  to={`/events/${entry.eventId}`}
                                  onClick={() => setAlertsOpen(false)}
                                  className="font-semibold text-[#F8FAFC] hover:text-[#FF6B00]"
                                >
                                  {entry.eventName}
                                </Link>
                                <button
                                  type="button"
                                  onClick={() => leaveWaitlist(entry.eventId)}
                                  aria-label={`Remove waitlist alert for ${entry.eventName}`}
                                  className="text-slate-500 hover:text-red-400"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </div>
                              <p className="mt-1 text-[11px] text-slate-400">
                                Alerting {entry.email}
                              </p>
                              <p
                                className={`mt-1.5 text-[11px] font-semibold ${
                                  seatsOpen ? "text-emerald-400" : "text-violet-300"
                                }`}
                              >
                                {seatsOpen
                                  ? `${live.availableSeats} seats available right now`
                                  : "Watching live seat inventory"}
                              </p>
                            </li>
                          );
                        })}
                      </ul>
                    ) : null}
                  </div>
                )}
              </div>
            ) : null}
          </div>

          {user ? (
            <>
              <span className="ml-1 text-sm text-slate-400">
                Hi, <strong className="font-semibold text-[#F8FAFC]">{user.name}</strong>
              </span>
              <button
                type="button"
                onClick={handleLogout}
                className="rounded-xl border border-slate-700 bg-[#1E293B] px-3.5 py-2 text-sm font-medium text-[#F8FAFC] transition hover:border-slate-500 hover:bg-slate-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF6B00]"
              >
                Log out
              </button>
            </>
          ) : (
            <>
              <Link
                to="/login"
                className="rounded-xl px-3.5 py-2 text-sm font-medium text-slate-200 transition hover:bg-[#1E293B] hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF6B00]"
              >
                Sign in
              </Link>
              <Link
                to="/register"
                className="neon-gradient-btn rounded-xl px-4 py-2 text-sm font-semibold text-white shadow-[0_0_20px_rgba(255,107,0,0.3)] transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF6B00]"
              >
                Create account
              </Link>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={() => setMenuOpen((prev) => !prev)}
          aria-label="Toggle navigation menu"
          className="rounded-xl border border-slate-700 bg-[#1E293B] p-2 text-[#F8FAFC] md:hidden"
        >
          {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {menuOpen ? (
        <div className="border-t border-slate-800 bg-[#0B0F1A] px-4 py-4 md:hidden">
          <div className="flex flex-col gap-3">
            <Link
              to="/"
              onClick={() => setMenuOpen(false)}
              className="text-sm font-medium text-slate-200"
            >
              Discover
            </Link>
            <Link
              to="/?saved=1"
              onClick={() => setMenuOpen(false)}
              className="text-sm font-medium text-pink-300"
            >
              Saved Wishlist ({wishlistIds.length})
            </Link>
            {user ? (
              <Link
                to="/my-bookings"
                onClick={() => setMenuOpen(false)}
                className="text-sm font-medium text-slate-200"
              >
                My Bookings
              </Link>
            ) : null}
            {user?.role === "admin" ? (
              <Link
                to="/admin"
                onClick={() => setMenuOpen(false)}
                className="text-sm font-medium text-[#FF6B00]"
              >
                Admin Dashboard
              </Link>
            ) : null}
            <div className="mt-1 flex flex-wrap gap-2 border-t border-slate-800 pt-3">
              {user ? (
                <button
                  type="button"
                  onClick={handleLogout}
                  className="w-full rounded-xl border border-slate-700 bg-[#1E293B] px-4 py-2 text-sm font-medium text-white"
                >
                  Log out
                </button>
              ) : (
                <>
                  <Link
                    to="/login"
                    onClick={() => setMenuOpen(false)}
                    className="flex-1 rounded-xl border border-slate-700 bg-[#1E293B] px-4 py-2 text-center text-sm font-medium text-white"
                  >
                    Sign in
                  </Link>
                  <Link
                    to="/register"
                    onClick={() => setMenuOpen(false)}
                    className="neon-gradient-btn flex-1 rounded-xl px-4 py-2 text-center text-sm font-semibold text-white"
                  >
                    Create account
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>
      ) : null}
    </header>
  );
}
