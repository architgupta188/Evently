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
        className={`rounded-full px-4 py-1.5 text-sm font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#743014] ${
          selected === "All" && !savedOnly && !recommendedOnly
            ? "neon-gradient-btn text-white shadow-md shadow-[#743014]/20"
            : "border border-[#D7C5A5] bg-[#E8D1A7]/70 text-[#442D1C] hover:border-[#84592B] hover:text-[#743014]"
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
            className={`rounded-full px-4 py-1.5 text-sm font-medium transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#743014] ${
              active
                ? "neon-gradient-btn text-white shadow-md shadow-[#84592B]/20"
                : "border border-[#D7C5A5] bg-[#E8D1A7]/70 text-[#442D1C] hover:border-[#743014]/60 hover:text-[#743014]"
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
          className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-sm font-medium transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9D9167] ${
            recommendedOnly
              ? "bg-[#9D9167] text-white shadow-md shadow-[#442D1C]/15"
              : "border border-[#D7C5A5] bg-[#E8D1A7]/70 text-[#442D1C] hover:border-[#9D9167]/70 hover:text-[#743014]"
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
          className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-sm font-medium transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#84592B] ${
            savedOnly
              ? "bg-[#84592B] text-white shadow-md shadow-[#84592B]/20"
              : "border border-[#D7C5A5] bg-[#E8D1A7]/70 text-[#442D1C] hover:border-[#84592B]/70 hover:text-[#743014]"
          }`}
        >
          <Heart className={`h-3.5 w-3.5 ${savedOnly ? "fill-white" : ""}`} />
          Wishlist{savedCount ? ` (${savedCount})` : ""}
        </button>
      ) : null}
    </div>
  );
}
