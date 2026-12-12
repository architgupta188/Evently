import { motion } from "framer-motion";
import { ArrowRight, Sparkles } from "lucide-react";

export function HeroSection() {
  const scrollToDiscover = () => {
    const el = document.getElementById("discover-section");
    if (el) el.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <section className="relative overflow-hidden border-b border-[#D7C5A5] bg-[#F5EDDD]">
      <div className="relative mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12">
        <div className="grid grid-cols-1 items-center gap-8 rounded-3xl border border-[#D7C5A5] bg-[#E8D1A7] p-6 shadow-[0_14px_40px_rgba(68,45,28,0.08)] sm:p-10 lg:grid-cols-12">
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, ease: "easeOut" }}
            className="lg:col-span-7"
          >
            <span className="inline-flex items-center gap-2 rounded-full border border-[#D7C5A5] bg-[#FFF9EF] px-3.5 py-1 text-xs font-semibold tracking-wide text-[#746347]">
              <Sparkles className="h-3.5 w-3.5 text-[#743014]" />
              CONCERTS • STAND-UP • LIVE EXPERIENCES
            </span>

            <h1 className="mt-5 font-serif text-4xl font-semibold leading-[1.08] tracking-tight text-[#442D1C] sm:text-5xl lg:text-[3.4rem]">
              Book Tickets for{" "}
              <span className="italic text-[#743014]">
                Unforgettable Live Experiences
              </span>
            </h1>

            <p className="mt-4 max-w-xl text-base leading-relaxed text-[#746347] sm:text-lg">
              Discover intimate acoustic concerts and late-night stand-up shows. Preview venues in 2D or 3D, lock exact seats across VIP, Premium, and General zones, and carry instant QR digital tickets.
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-3.5">
              <button
                type="button"
                onClick={scrollToDiscover}
                className="neon-gradient-btn inline-flex items-center gap-2 rounded-2xl px-6 py-3.5 text-sm font-bold text-[#FFF9EF] shadow-md shadow-[#743014]/20 transition hover:scale-[1.02] active:scale-[0.98]"
              >
                Explore Events
                <ArrowRight className="h-4 w-4" />
              </button>

              <a
                href="#comedy-section"
                className="inline-flex items-center gap-2 rounded-2xl border border-[#D7C5A5] bg-[#FFF9EF] px-5 py-3.5 text-sm font-semibold text-[#442D1C] transition hover:border-[#84592B] hover:text-[#743014]"
              >
                Browse Stand-up Comedy
              </a>
            </div>
          </motion.div>

          {/* Editorial Warm Showcase Cards */}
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
              className="relative w-48 -rotate-3 overflow-hidden rounded-3xl border border-[#D7C5A5] bg-[#442D1C] shadow-xl shadow-[#442D1C]/20 sm:w-56"
            >
              <img
                src="/posters/concert-indie.jpg"
                alt=""
                className="h-56 w-full object-cover object-[50%_20%] sm:h-64"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#442D1C]/95 via-[#442D1C]/35 to-transparent" />
              <div className="absolute bottom-3 left-3.5 right-3.5">
                <p className="font-serif text-lg font-semibold leading-tight text-[#FFF9EF]">
                  Live Concert
                </p>
                <p className="text-xs font-medium text-[#E8D1A7]">
                  Arena • VIP &amp; General Tiers
                </p>
              </div>
            </motion.div>

            <motion.div
              whileHover={{ rotate: 0, y: -6 }}
              transition={{ type: "spring", stiffness: 260, damping: 20 }}
              className="relative mt-8 w-44 rotate-3 overflow-hidden rounded-3xl border border-[#D7C5A5] bg-[#442D1C] shadow-xl shadow-[#442D1C]/20 sm:w-52"
            >
              <img
                src="/posters/comedy-standup.jpg"
                alt=""
                className="h-52 w-full object-cover object-top sm:h-60"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#442D1C]/95 via-[#442D1C]/35 to-transparent" />
              <div className="absolute bottom-3 left-3.5 right-3.5">
                <p className="font-serif text-lg font-semibold leading-tight text-[#FFF9EF]">
                  Stand-up Comedy
                </p>
                <p className="text-xs font-medium text-[#E8D1A7]">
                  Front-row Club Stages
                </p>
              </div>
            </motion.div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
