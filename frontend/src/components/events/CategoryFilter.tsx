import { Heart, Sparkles } from "lucide-react";

const PRIMARY_CATEGORIES = ["Live Concerts", "Stand-up Comedy"];

export function CategoryFilter({
  categories,
  selected,
  onSelect,
  savedOnly,
  savedCount,
  onToggleSaved,
  recommendedOnly,
  onToggleRecommended,
}: {
  categories: string[];
  selected: string;
  onSelect: (category: string) => void;
  savedOnly?: boolean;
  savedCount?: number;
  onToggleSaved?: () => void;
  recommendedOnly?: boolean;
  onToggleRecommended?: () => void;
}) {
  const extras = categories.filter(
    (cat) => cat && !PRIMARY_CATEGORIES.includes(cat) && cat !== "Concert"
  );
  const options = [...PRIMARY_CATEGORIES, ...Array.from(new Set(extras))];

  return (
    <div
      className="flex flex-wrap items-center gap-2"
      role="group"
      aria-label="Event categories"
    >
      <button
        type="button"
        onClick={() => onSelect("All")}
        className={`rounded-full px-4 py-1.5 text-sm font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF6B00] ${
          selected === "All" && !savedOnly && !recommendedOnly
            ? "neon-gradient-btn text-white shadow-[0_0_20px_rgba(255,107,0,0.35)]"
            : "border border-slate-700 bg-[#1E293B]/70 text-slate-300 hover:border-slate-500 hover:text-white"
        }`}
      >
        All categories
      </button>

      {options.map((cat) => {
        const active = selected === cat && !savedOnly && !recommendedOnly;
        return (
          <button
            key={cat}
            type="button"
            onClick={() => onSelect(cat)}
            className={`rounded-full px-4 py-1.5 text-sm font-medium transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF6B00] ${
              active
                ? "neon-gradient-btn text-white shadow-[0_0_20px_rgba(236,72,153,0.3)]"
                : "border border-slate-700 bg-[#1E293B]/70 text-slate-200 hover:border-[#FF6B00]/60 hover:text-white"
            }`}
          >
            {cat}
          </button>
        );
      })}

      {onToggleRecommended ? (
        <button
          type="button"
          onClick={onToggleRecommended}
          className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-sm font-medium transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#8B5CF6] ${
            recommendedOnly
              ? "bg-[#8B5CF6] text-white shadow-[0_0_18px_rgba(139,92,246,0.45)]"
              : "border border-slate-700 bg-[#1E293B]/70 text-violet-200 hover:border-[#8B5CF6]/70 hover:text-white"
          }`}
        >
          <Sparkles className="h-3.5 w-3.5" />
          For You
        </button>
      ) : null}

      {onToggleSaved ? (
        <button
          type="button"
          onClick={onToggleSaved}
          className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-sm font-medium transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#EC4899] ${
            savedOnly
              ? "bg-[#EC4899] text-white shadow-[0_0_18px_rgba(236,72,153,0.45)]"
              : "border border-slate-700 bg-[#1E293B]/70 text-pink-200 hover:border-[#EC4899]/70 hover:text-white"
          }`}
        >
          <Heart className={`h-3.5 w-3.5 ${savedOnly ? "fill-white" : ""}`} />
          Wishlist{savedCount ? ` (${savedCount})` : ""}
        </button>
      ) : null}
    </div>
  );
}
