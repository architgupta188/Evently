import { motion } from "framer-motion";
import { Check, CheckCircle2 } from "lucide-react";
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
      .then((row) => {
        if (active) setBooking(row);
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
      <div className="mx-auto max-w-2xl px-4 py-12 sm:px-6">
        <LoadingState message="Confirming your ticket details..." />
      </div>
    );
  }

  if (error || !booking) {
    return (
      <div className="mx-auto max-w-2xl space-y-4 px-4 py-12 sm:px-6">
        <ErrorState message={error ?? "Booking confirmation not found"} />
        <Link
          to="/my-bookings"
          className="inline-flex text-sm font-semibold text-[#FF6B00]"
        >
          Go to My Bookings
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <ol
        aria-label="Checkout progress"
        className="mb-6 flex items-center justify-center gap-3 text-xs font-semibold"
      >
        {["Select Seats", "Review", "Confirm"].map((stepLabel, idx) => (
          <li key={stepLabel} className="flex items-center gap-2 text-emerald-300">
            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-emerald-500 text-slate-950">
              <Check className="h-3 w-3" />
            </span>
            <span>{stepLabel}</span>
            {idx < 2 ? <span className="h-px w-6 bg-emerald-500/40" /> : null}
          </li>
        ))}
      </ol>

      <motion.div
        initial={{ opacity: 0, scale: 0.98 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.25 }}
        className="rounded-3xl border border-slate-700/70 bg-[#111827]/95 p-6 shadow-2xl sm:p-8"
      >
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-400">
            <CheckCircle2 className="h-7 w-7" />
          </div>
          <div>
            <h1 className="font-display text-2xl font-extrabold text-[#F8FAFC]">
              Booking Confirmed
            </h1>
            <p className="text-sm text-slate-400">
              Simulated checkout completed — your seats are reserved and your QR pass is ready.
            </p>
          </div>
        </div>

        <div className="mt-6">
          <DigitalTicket booking={booking} />
        </div>

        <div className="mt-8 flex flex-wrap gap-3">
          <Link
            to="/my-bookings"
            className="neon-gradient-btn rounded-xl px-5 py-2.5 text-sm font-semibold text-white shadow-[0_0_20px_rgba(255,107,0,0.3)] transition hover:scale-[1.02]"
          >
            View My Bookings
          </Link>
          <Link
            to="/"
            className="rounded-xl border border-slate-700 bg-[#1E293B] px-5 py-2.5 text-sm font-medium text-slate-200 transition hover:bg-slate-700"
          >
            Browse more events
          </Link>
        </div>
      </motion.div>
    </div>
  );
}
