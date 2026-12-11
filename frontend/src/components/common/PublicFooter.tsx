import { Sparkles } from "lucide-react";

export function PublicFooter() {
  return (
    <footer className="border-t border-slate-800/80 bg-[#0B0F1A]/95">
      <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-3 px-4 py-7 text-xs text-[#94A3B8] sm:flex-row sm:items-center sm:px-6">
        <div className="flex items-center gap-2">
          <span className="inline-flex h-6 w-6 items-center justify-center rounded-lg bg-[#1E293B] text-[#FF6B00]">
            <Sparkles className="h-3.5 w-3.5" />
          </span>
          <p className="font-display text-sm font-semibold text-[#F8FAFC]">
            Event<span className="text-[#FF6B00]">ly</span> — Live Concerts & Stand-up Comedy
          </p>
        </div>
        <p className="text-slate-400">
          Simulated ticket reservations for demonstration. No real payment is processed.
        </p>
      </div>
    </footer>
  );
}
