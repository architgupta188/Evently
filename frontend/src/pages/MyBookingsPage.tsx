import { X } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { BookingCard } from "../components/bookings/BookingCard";
import { CancelConfirmationDialog } from "../components/bookings/CancelConfirmationDialog";
import { DigitalTicket } from "../components/bookings/DigitalTicket";
import { EmptyState, ErrorState, LoadingState } from "../components/common/StatusStates";
import { WaitlistCard } from "../components/waitlist/WaitlistCard";
import { useAuth } from "../context/AuthContext";
import { cancelBooking, listMyBookings } from "../services/bookingService";
import { cancelWaitlistEntry, listMyWaitlist } from "../services/waitlistService";
import type { Booking, WaitlistEntryData } from "../types/domain";

export function MyBookingsPage() {
  const { token } = useAuth();
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [waitlist, setWaitlist] = useState<WaitlistEntryData[]>([]);
  const [cancellingWaitlistId, setCancellingWaitlistId] = useState<string | null>(
    null
  );
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [pendingCancel, setPendingCancel] = useState<Booking | null>(null);
  const [cancelling, setCancelling] = useState(false);
  const [ticketBooking, setTicketBooking] = useState<Booking | null>(null);

  const loadBookings = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError(null);
    try {
      const [rows, waitlistRows] = await Promise.all([
        listMyBookings(token),
        listMyWaitlist(token).catch(() => [] as WaitlistEntryData[]),
      ]);
      setBookings(rows);
      setWaitlist(waitlistRows);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load bookings");
    } finally {
      setLoading(false);
    }
  }, [token]);

  const handleLeaveWaitlist = async (entryId: string) => {
    if (!token) return;
    setCancellingWaitlistId(entryId);
    setActionError(null);
    try {
      await cancelWaitlistEntry(entryId, token);
      setWaitlist((prev) =>
        prev.map((row) =>
          row.id === entryId ? { ...row, status: "cancelled" } : row
        )
      );
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : "Could not cancel waitlist entry"
      );
    } finally {
      setCancellingWaitlistId(null);
    }
  };

  useEffect(() => {
    loadBookings();
  }, [loadBookings]);

  const handleConfirmCancel = async () => {
    if (!pendingCancel || !token) return;
    setCancelling(true);
    setActionError(null);
    try {
      const updated = await cancelBooking(pendingCancel.id, token);
      setBookings((prev) =>
        prev.map((row) => (row.id === updated.id ? updated : row))
      );
      setPendingCancel(null);
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : "Could not cancel booking"
      );
      setPendingCancel(null);
    } finally {
      setCancelling(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-8 sm:px-6">
      <div>
        <h1 className="font-display text-2xl font-extrabold tracking-tight text-[#442D1C] sm:text-3xl">
          My Bookings
        </h1>
        <p className="mt-1 text-sm text-[#746347]">
          Review your confirmed reservations, download QR entry passes, or cancel eligible tickets before an event starts.
        </p>
      </div>

      {actionError ? <ErrorState message={actionError} /> : null}

      {loading ? (
        <LoadingState message="Loading your bookings..." />
      ) : error ? (
        <ErrorState message={error} onRetry={loadBookings} />
      ) : bookings.length === 0 ? (
        <EmptyState
          title="No bookings yet"
          description="Explore upcoming concerts and stand-up comedy shows to reserve your first seats in seconds."
          action={
            <Link
              to="/"
              className="neon-gradient-btn rounded-xl px-5 py-2.5 text-sm font-semibold text-white transition"
            >
              Browse events
            </Link>
          }
        />
      ) : (
        <div className="space-y-4">
          {bookings.map((booking) => (
            <BookingCard
              key={booking.id}
              booking={booking}
              onRequestCancel={setPendingCancel}
              onViewTicket={setTicketBooking}
            />
          ))}
        </div>
      )}

      {!loading && !error ? (
        <section id="waitlist" className="space-y-4 border-t border-[#D7C5A5] pt-8">
          <div>
            <h2 className="font-display text-xl font-bold text-[#442D1C]">
              My Waitlist &amp; Priority Alerts
            </h2>
            <p className="mt-1 text-xs text-[#746347]">
              Track your FIFO queue status, 15-minute notified booking windows, and section preferences.
            </p>
          </div>

          {waitlist.length === 0 ? (
            <div className="rounded-2xl border border-[#D7C5A5] bg-[#FFF9EF]/70 p-5 text-xs text-[#746347]">
              You have no waitlist entries yet. When an event or seating zone sells out, join its waitlist from the event details page.
            </div>
          ) : (
            <div className="space-y-3">
              {waitlist.map((entry) => (
                <WaitlistCard
                  key={entry.id}
                  entry={entry}
                  onCancel={handleLeaveWaitlist}
                  cancelling={cancellingWaitlistId === entry.id}
                />
              ))}
            </div>
          )}
        </section>
      ) : null}

      {ticketBooking ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label="Digital booking ticket"
        >
          <div className="relative w-full max-w-2xl">
            <button
              type="button"
              onClick={() => setTicketBooking(null)}
              aria-label="Close digital ticket"
              className="absolute -top-3 -right-3 z-10 flex h-9 w-9 items-center justify-center rounded-full border border-[#D7C5A5] bg-[#FFF9EF] text-[#442D1C] shadow-md transition hover:bg-[#E8D1A7]"
            >
              <X className="h-4 w-4" />
            </button>
            <DigitalTicket booking={ticketBooking} />
          </div>
        </div>
      ) : null}

      <CancelConfirmationDialog
        booking={pendingCancel}
        submitting={cancelling}
        onConfirm={handleConfirmCancel}
        onClose={() => setPendingCancel(null)}
      />
    </div>
  );
}
