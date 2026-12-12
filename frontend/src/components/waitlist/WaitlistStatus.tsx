import { Bell, CheckCircle2, Clock, Hourglass, XCircle } from "lucide-react";
import { useEffect, useState } from "react";
import type { WaitlistStatusType } from "../../types/domain";
import { formatMmSs } from "../seats/SeatLockTimer";

const STATUS_STYLE: Record<
  WaitlistStatusType,
  { label: string; badgeClass: string; helper: string }
> = {
  waiting: {
    label: "Waiting (FIFO Queue)",
    badgeClass: "border-[#8B5CF6]/50 bg-[#8B5CF6]/15 text-violet-200",
    helper: "In FIFO order — we will notify you as soon as seats reopen.",
  },
  notified: {
    label: "Notified — Seats Open!",
    badgeClass: "border-emerald-500/50 bg-emerald-500/15 text-emerald-200",
    helper: "Priority booking window active. Confirm seats before it expires.",
  },
  fulfilled: {
    label: "Booked",
    badgeClass: "border-sky-500/50 bg-sky-500/15 text-sky-200",
    helper: "Your waitlist notification was converted into a booking.",
  },
  cancelled: {
    label: "Cancelled",
    badgeClass: "border-slate-600 bg-slate-800/80 text-slate-400",
    helper: "Removed from the waitlist queue.",
  },
  expired: {
    label: "Notification Expired",
    badgeClass: "border-amber-500/45 bg-amber-500/15 text-amber-200",
    helper: "The 15-minute priority window ended. Rejoin if you still need seats.",
  },
};

export function WaitlistStatus({
  status,
  expiresAt,
}: {
  status: WaitlistStatusType;
  expiresAt?: string | null;
}) {
  const [secondsLeft, setSecondsLeft] = useState<number>(() =>
    expiresAt
      ? Math.max(0, Math.floor((new Date(expiresAt).getTime() - Date.now()) / 1000))
      : 0
  );

  useEffect(() => {
    if (status !== "notified" || !expiresAt) return;
    const tick = () => {
      setSecondsLeft(
        Math.max(0, Math.floor((new Date(expiresAt).getTime() - Date.now()) / 1000))
      );
    };
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [status, expiresAt]);

  const meta = STATUS_STYLE[status] ?? STATUS_STYLE.waiting;

  return (
    <div className="space-y-1">
      <div className="flex flex-wrap items-center gap-2">
        <span
          className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${meta.badgeClass}`}
        >
          {status === "waiting" ? (
            <Hourglass className="h-3 w-3" />
          ) : status === "notified" ? (
            <Bell className="h-3 w-3 animate-pulse" />
          ) : status === "fulfilled" ? (
            <CheckCircle2 className="h-3 w-3" />
          ) : (
            <XCircle className="h-3 w-3" />
          )}
          {meta.label}
        </span>

        {status === "notified" && expiresAt && secondsLeft > 0 ? (
          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-300 tabular-nums">
            <Clock className="h-3 w-3" />
            {formatMmSs(secondsLeft)} left
          </span>
        ) : null}
      </div>
      <p className="text-[11px] text-slate-400">{meta.helper}</p>
    </div>
  );
}
