import { AlertCircle, CalendarX2, Loader2 } from "lucide-react";

export function LoadingState({ message = "Loading..." }: { message?: string }) {
  return (
    <div
      className="flex flex-col items-center justify-center rounded-2xl border border-[#D7C5A5] bg-[#E8D1A7]/60 px-6 py-16 text-center backdrop-blur"
      role="status"
      aria-live="polite"
    >
      <Loader2 className="h-7 w-7 animate-spin text-[#743014]" />
      <p className="mt-3 text-sm font-medium text-[#442D1C]">{message}</p>
    </div>
  );
}

export function EventGridSkeleton({ message = "Finding upcoming events..." }: { message?: string }) {
  return (
    <div role="status" aria-live="polite" className="space-y-4">
      <div className="flex items-center gap-2 text-xs font-medium text-[#746347]">
        <Loader2 className="h-4 w-4 animate-spin text-[#743014]" />
        <span>{message}</span>
      </div>
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, idx) => (
          <div
            key={idx}
            className="animate-pulse overflow-hidden rounded-2xl border border-[#D7C5A5] bg-[#E8D1A7]/60"
          >
            <div className="h-48 w-full bg-[#E8D1A7]/80" />
            <div className="space-y-3 p-5">
              <div className="flex justify-between">
                <div className="h-5 w-24 rounded-full bg-[#E8D1A7]" />
                <div className="h-5 w-20 rounded-full bg-[#E8D1A7]" />
              </div>
              <div className="h-6 w-3/4 rounded-lg bg-[#E8D1A7]" />
              <div className="h-4 w-1/2 rounded bg-[#E8D1A7]/80" />
              <div className="h-4 w-2/3 rounded bg-[#E8D1A7]/80" />
              <div className="mt-4 flex items-center justify-between border-t border-[#D7C5A5] pt-4">
                <div className="h-7 w-24 rounded bg-[#E8D1A7]" />
                <div className="h-9 w-24 rounded-xl bg-[#E8D1A7]" />
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[#D7C5A5] bg-[#E8D1A7]/40 px-6 py-14 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#743014]/15 text-[#743014]">
        <CalendarX2 className="h-6 w-6" />
      </div>
      <h2 className="mt-4 font-display text-lg font-semibold text-[#442D1C]">
        {title}
      </h2>
      <p className="mt-1 max-w-md text-sm text-[#746347]">{description}</p>
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  );
}

export function ErrorState({
  message,
  onRetry,
}: {
  message: string;
  onRetry?: () => void;
}) {
  return (
    <div
      role="alert"
      className="flex flex-col items-start justify-between gap-4 rounded-2xl border border-red-500/40 bg-red-50 p-5 text-red-900 sm:flex-row sm:items-center"
    >
      <div className="flex items-start gap-3">
        <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-700" />
        <p className="text-sm font-medium">{message}</p>
      </div>
      {onRetry ? (
        <button
          type="button"
          onClick={onRetry}
          className="rounded-lg border border-red-400/40 bg-red-100 px-3.5 py-1.5 text-xs font-semibold text-red-900 transition hover:bg-red-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#743014]"
        >
          Try again
        </button>
      ) : null}
    </div>
  );
}

export function AuthError({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <div
      role="alert"
      className="flex items-center gap-2.5 rounded-xl border border-red-500/40 bg-red-50 px-4 py-3 text-sm font-medium text-red-900"
    >
      <AlertCircle className="h-4 w-4 shrink-0 text-red-700" />
      <span>{message}</span>
    </div>
  );
}
