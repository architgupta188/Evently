import { motion } from "framer-motion";
import { ArrowRight, Compass, MapPinned, QrCode, Sparkles, Zap } from "lucide-react";

const FEATURE_PILLARS = [
  {
    icon: Zap,
    title: "Instant Booking",
    desc: "Confirm seats in seconds",
    accent: "text-[#FF6B00] bg-[#FF6B00]/15 border-[#FF6B00]/30",
  },
  {
    icon: MapPinned,
    title: "Interactive Seat Map",
    desc: "2D SVG & 3D auditorium view",
    accent: "text-[#8B5CF6] bg-[#8B5CF6]/15 border-[#8B5CF6]/30",
  },
  {
    icon: QrCode,
    title: "Digital Tickets",
    desc: "Scannable QR entry pass",
    accent: "text-[#EC4899] bg-[#EC4899]/15 border-[#EC4899]/30",
  },
  {
    icon: Compass,
    title: "Curated Lineups",
    desc: "Concerts, comedy & live shows",
    accent: "text-emerald-400 bg-emerald-500/15 border-emerald-500/30",
  },
];

export function HeroSection() {
  const scrollToDiscover = () => {
    const el = document.getElementById("discover-section");
    if (el) el.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <section className="relative overflow-hidden border-b border-slate-800/80 bg-[#0B0F1A]">
      {/* Ambient concert stage spotlights */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden"
      >
        <div className="absolute -left-24 top-0 h-96 w-96 rounded-full bg-[#8B5CF6]/20 blur-[120px]" />
        <div className="absolute right-0 top-10 h-96 w-96 rounded-full bg-[#EC4899]/15 blur-[130px]" />
        <div className="absolute bottom-0 left-1/3 h-80 w-80 rounded-full bg-[#FF6B00]/15 blur-[120px]" />
      </div>

      <div className="relative mx-auto max-w-6xl px-4 pb-10 pt-10 sm:px-6 sm:pb-14 sm:pt-14">
        <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, ease: "easeOut" }}
            className="lg:col-span-7"
          >
            <span className="inline-flex items-center gap-2 rounded-full border border-[#8B5CF6]/40 bg-[#8B5CF6]/15 px-3.5 py-1 text-xs font-semibold text-violet-200 backdrop-blur">
              <Sparkles className="h-3.5 w-3.5 text-[#EC4899]" />
              Concerts • Stand-up • Live Experiences
            </span>

            <h1 className="mt-5 font-display text-4xl font-extrabold leading-[1.08] tracking-tight text-[#F8FAFC] sm:text-5xl lg:text-6xl">
              Book Tickets for{" "}
              <span className="bg-gradient-to-r from-[#FF6B00] via-[#EC4899] to-[#8B5CF6] bg-clip-text text-transparent">
                Unforgettable Live Experiences
              </span>
            </h1>

            <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-300 sm:text-lg">
              Discover headline concerts and late-night stand-up shows. Preview venues in 2D or 3D, lock exact seats across VIP, Premium, and General zones, and carry instant QR digital tickets.
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-3.5">
              <button
                type="button"
                onClick={scrollToDiscover}
                className="neon-gradient-btn inline-flex items-center gap-2 rounded-2xl px-6 py-3.5 text-sm font-bold text-white shadow-[0_0_28px_rgba(255,107,0,0.4)] transition hover:scale-[1.02] active:scale-[0.98]"
              >
                Explore Events
                <ArrowRight className="h-4 w-4" />
              </button>

              <a
                href="#comedy-section"
                className="inline-flex items-center gap-2 rounded-2xl border border-slate-700 bg-[#1E293B]/70 px-5 py-3.5 text-sm font-semibold text-slate-100 backdrop-blur transition hover:border-[#EC4899]/60 hover:bg-[#1E293B]"
              >
                Browse Stand-up Comedy
              </a>
            </div>
          </motion.div>

          {/* Reference-inspired tilted glowing category showcase cards */}
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.4, delay: 0.08 }}
            className="relative flex items-center justify-center gap-4 lg:col-span-5"
            aria-hidden="true"
          >
            <motion.div
              whileHover={{ rotate: 0, y: -6 }}
              transition={{ type: "spring", stiffness: 260, damping: 20 }}
              className="relative w-48 -rotate-3 overflow-hidden rounded-3xl border border-[#8B5CF6]/60 bg-[#111827] shadow-[0_0_40px_rgba(139,92,246,0.28)] sm:w-56"
            >
              <img
                src="/posters/concert-indie.jpg"
                alt=""
                className="h-56 w-full object-cover sm:h-64"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#0B0F1A] via-[#0B0F1A]/30 to-transparent" />
              <div className="absolute bottom-3 left-3.5 right-3.5">
                <p className="font-display text-lg font-extrabold leading-tight text-white">
                  Live Concert
                </p>
                <p className="text-xs font-medium text-violet-200">
                  Arena • VIP &amp; General Tiers
                </p>
              </div>
            </motion.div>

            <motion.div
              whileHover={{ rotate: 0, y: -6 }}
              transition={{ type: "spring", stiffness: 260, damping: 20 }}
              className="relative mt-8 w-44 rotate-3 overflow-hidden rounded-3xl border border-[#FF6B00]/60 bg-[#111827] shadow-[0_0_40px_rgba(255,107,0,0.28)] sm:w-52"
            >
              <img
                src="/posters/comedy-standup.jpg"
                alt=""
                className="h-52 w-full object-cover sm:h-60"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#0B0F1A] via-[#0B0F1A]/30 to-transparent" />
              <div className="absolute bottom-3 left-3.5 right-3.5">
                <p className="font-display text-lg font-extrabold leading-tight text-white">
                  Stand-up Comedy
                </p>
                <p className="text-xs font-medium text-orange-200">
                  Front-row Club Stages
                </p>
              </div>
            </motion.div>
          </motion.div>
        </div>

        {/* Bottom 4 feature strip matching reference */}
        <div className="mt-10 grid grid-cols-2 gap-3 border-t border-slate-800/80 pt-7 lg:grid-cols-4">
          {FEATURE_PILLARS.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="flex items-center gap-3 rounded-2xl border border-slate-800/80 bg-[#111827]/70 px-3.5 py-3 backdrop-blur"
              >
                <span
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border ${item.accent}`}
                >
                  <Icon className="h-4 w-4" />
                </span>
                <div className="min-w-0">
                  <p className="truncate font-display text-xs font-bold text-[#F8FAFC] sm:text-sm">
                    {item.title}
                  </p>
                  <p className="truncate text-[11px] text-slate-400">
                    {item.desc}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
