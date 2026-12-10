import { Sparkles } from "lucide-react";

export function HeroSection() {
  return (
    <section className="border-b border-[#E7E5E4] bg-white">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-orange-200 bg-orange-50 px-3 py-1 text-xs font-semibold text-[#EA580C]">
          <Sparkles className="h-3.5 w-3.5" />
          Concerts & Live Experiences
        </span>
        <h1 className="mt-4 max-w-2xl text-3xl font-bold tracking-tight text-[#171717] sm:text-5xl">
          Live Concert & Event Tickets
        </h1>
        <p className="mt-4 max-w-2xl text-base text-[#737373] sm:text-lg">
          Discover upcoming live concerts, compare venues and ticket prices, and
          reserve seats in seconds with instant booking confirmation.
        </p>
      </div>
    </section>
  );
}
