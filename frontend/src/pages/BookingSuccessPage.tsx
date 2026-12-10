import { CheckCircle2 } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import { DigitalTicket } from "../components/bookings/DigitalTicket";
import { ErrorState, LoadingState } from "../components/common/StatusStates";
import { useAuth } from "../context/AuthContext";
import { getBookingById } from "../services/bookingService";
import type { Booking } from "../types/domain";

export function BookingSuccessPage() {
  const { bookingId } = useParams<{ bookingId: string }>();
  const { token } = useAuth();
  const location = useLocation();
  const initialBooking =
    (location.state as { booking?: Booking } | null)?.booking ?? null;

  const [booking, setBooking] = useState<Booking | null>(initialBooking);
  const [loading, setLoading] = useState(!initialBooking);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (booking || !bookingId || !token) return;
    let active = true;
    setLoading(true);
    getBookingById(bookingId, token)
      .then((data) => {
        if (active) setBooking(data);
      })
      .catch((err) => {
        if (active) {
          setError(err instanceof Error ? err.message : "Could not load booking");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [booking, bookingId, token]);

  if (loading) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-12">
        <LoadingState message="Loading booking confirmation..." />
      </div>
    );
  }

  if (error || !booking) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-12">
        <ErrorState message={error ?? "Booking confirmation not found"} />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-12 sm:px-6">
      <div className="rounded-3xl border border-[#E7E5E4] bg-white p-6 shadow-xs sm:p-8">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
            <CheckCircle2 className="h-7 w-7" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-[#171717]">Booking Confirmed</h1>
            <p className="text-sm text-[#737373]">
              Simulated checkout completed — no payment was charged.
            </p>
          </div>
        </div>

        <div className="mt-6">
          <DigitalTicket booking={booking} />
        </div>

        <div className="mt-8 flex flex-wrap gap-3">
          <Link
            to="/my-bookings"
            className="rounded-xl bg-[#F97316] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#EA580C]"
          >
            View My Bookings
          </Link>
          <Link
            to="/"
            className="rounded-xl border border-[#E7E5E4] bg-white px-5 py-2.5 text-sm font-medium text-[#171717] transition hover:bg-stone-50"
          >
            Browse more events
          </Link>
        </div>
      </div>
    </div>
  );
}
