import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { BookingCard } from "../components/bookings/BookingCard";
import { CancelConfirmationDialog } from "../components/bookings/CancelConfirmationDialog";
import { EmptyState, ErrorState, LoadingState } from "../components/common/StatusStates";
import { useAuth } from "../context/AuthContext";
import { cancelBooking, listMyBookings } from "../services/bookingService";
import type { Booking } from "../types/domain";

export function MyBookingsPage() {
  const { token } = useAuth();
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [pendingCancel, setPendingCancel] = useState<Booking | null>(null);
  const [cancelling, setCancelling] = useState(false);

  const loadBookings = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError(null);
    try {
      const rows = await listMyBookings(token);
      setBookings(rows);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load bookings");
    } finally {
      setLoading(false);
    }
  }, [token]);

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
        <h1 className="text-2xl font-bold tracking-tight text-[#171717] sm:text-3xl">
          My Bookings
        </h1>
        <p className="mt-1 text-sm text-[#737373]">
          Review your confirmed reservations or cancel eligible tickets before an
          event starts.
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
          description="Explore upcoming concerts and book your first ticket in seconds."
          action={
            <Link
              to="/"
              className="rounded-xl bg-[#F97316] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#EA580C]"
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
            />
          ))}
        </div>
      )}

      <CancelConfirmationDialog
        booking={pendingCancel}
        submitting={cancelling}
        onConfirm={handleConfirmCancel}
        onClose={() => setPendingCancel(null)}
      />
    </div>
  );
}
