import { CheckCircle2 } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import { ErrorState, LoadingState } from "../components/common/StatusStates";
import { useAuth } from "../context/AuthContext";
import { getBookingById } from "../services/bookingService";
import type { Booking } from "../types/domain";
import { formatCurrency, formatEventDate } from "../utils/format";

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

        <div className="mt-6 rounded-2xl border border-orange-200 bg-orange-50/70 p-4">
          <span className="block text-xs font-semibold uppercase tracking-wider text-[#EA580C]">
            Booking Reference ID
          </span>
          <p className="mt-1 break-all font-mono text-base font-bold text-[#171717]">
            {booking.id}
          </p>
        </div>

        <dl className="mt-6 space-y-3 border-t border-[#E7E5E4] pt-5 text-sm">
          <div className="flex justify-between gap-4">
            <dt className="text-[#737373]">Event</dt>
            <dd className="text-right font-semibold text-[#171717]">
              {booking.eventName}
            </dd>
          </div>
          {booking.venue ? (
            <div className="flex justify-between gap-4">
              <dt className="text-[#737373]">Venue</dt>
              <dd className="text-right text-[#171717]">{booking.venue}</dd>
            </div>
          ) : null}
          {booking.eventStartsAt ? (
            <div className="flex justify-between gap-4">
              <dt className="text-[#737373]">Event date</dt>
              <dd className="text-right text-[#171717]">
                {formatEventDate(booking.eventStartsAt)}
              </dd>
            </div>
          ) : null}
          <div className="flex justify-between gap-4">
            <dt className="text-[#737373]">Tickets</dt>
            <dd className="font-semibold text-[#171717]">{booking.tickets}</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-[#737373]">Price per ticket</dt>
            <dd className="text-[#171717]">
              {formatCurrency(booking.unitPriceAtBooking)}
            </dd>
          </div>
          <div className="flex justify-between gap-4 border-t border-[#E7E5E4] pt-3 text-base">
            <dt className="font-semibold text-[#171717]">Total reserved</dt>
            <dd className="font-bold text-[#171717]">
              {formatCurrency(booking.totalPrice)}
            </dd>
          </div>
        </dl>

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
