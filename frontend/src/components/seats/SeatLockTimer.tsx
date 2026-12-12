import { AlertTriangle, Clock, Unlock } from "lucide-react";
import { useEffect, useRef, useState } from "react";

function computeRemainingSeconds(expiresAt: string): number {
  const ms = new Date(expiresAt).getTime() - Date.now();
  return Math.max(0, Math.floor(ms / 1000));
}

export function formatMmSs(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export function SeatLockTimer({
  expiresAt,
  onExpire,
  onRelease,
  expiredMessage,
}: {
  expiresAt: string | null;
  onExpire: () => void;
  onRelease?: () => void;
  expiredMessage?: string | null;
}) {
  const [secondsLeft, setSecondsLeft] = useState<number>(() =>
    expiresAt ? computeRemainingSeconds(expiresAt) : 0
  );
  const firedRef = useRef(false);

  useEffect(() => {
    firedRef.current = false;
    if (!expiresAt) {
      setSecondsLeft(0);
      return;
    }

    const tick = () => {
      const rem = computeRemainingSeconds(expiresAt);
      setSecondsLeft(rem);
      if (rem <= 0 && !firedRef.current) {
        firedRef.current = true;
        onExpire();
      }
    };

    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [expiresAt, onExpire]);

  if (expiredMessage) {
    return (
      <div
        role="alert"
        className="flex items-start gap-3 rounded-2xl border border-red-500/45 bg-red-50 p-4 text-sm text-red-900"
      >
        <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-red-700" />
        <div>
          <p className="font-display font-bold text-red-900">
            Seat reservation expired
          </p>
          <p className="mt-0.5 text-xs text-red-900">{expiredMessage}</p>
        </div>
      </div>
    );
  }

  if (!expiresAt) return null;

  const urgent = secondsLeft <= 60;

  return (
    <div
      role="status"
      aria-live="polite"
      className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl border p-3.5 text-sm transition ${
        urgent
          ? "border-[#84592B]/60 bg-[#84592B]/15 text-[#442D1C]"
          : "border-[#743014]/45 bg-[#743014]/10 text-[#442D1C]"
      }`}
    >
      <div className="flex items-center gap-2.5">
        <Clock
          className={`h-4 w-4 shrink-0 ${
            urgent ? "animate-pulse text-[#84592B]" : "text-[#743014]"
          }`}
        />
        <p className="text-xs sm:text-sm font-medium">
          Your seats are reserved for{" "}
          <strong className="font-display font-extrabold tabular-nums text-[#442D1C]">
            {formatMmSs(secondsLeft)}
          </strong>{" "}
          minutes.
        </p>
      </div>

      {onRelease ? (
        <button
          type="button"
          onClick={onRelease}
          className="inline-flex items-center gap-1 rounded-xl border border-[#D7C5A5] bg-[#F5EDDD]/80 px-2.5 py-1 text-xs font-medium text-[#442D1C] transition hover:border-[#84592B] hover:text-[#743014]"
        >
          <Unlock className="h-3 w-3" />
          Release Hold
        </button>
      ) : null}
    </div>
  );
}
