const PRIMARY_CATEGORIES = ["Live Concerts", "Stand-up Comedy"];

export function CategoryFilter({
  categories,
  selected,
  onSelect,
}: {
  categories: string[];
  selected: string;
  onSelect: (category: string) => void;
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
      {options.map((cat) => {
        const active = selected === cat;
        return (
          <button
            key={cat}
            type="button"
            onClick={() => onSelect(cat)}
            className={`rounded-full px-4 py-1.5 text-sm font-medium transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F97316] ${
              active
                ? "bg-[#F97316] text-white shadow-xs"
                : "border border-[#E7E5E4] bg-white text-[#171717] hover:border-[#F97316]/50 hover:text-[#F97316]"
            }`}
          >
            {cat}
          </button>
        );
      })}
      <button
        type="button"
        onClick={() => onSelect("All")}
        className={`rounded-full px-4 py-1.5 text-sm font-medium transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F97316] ${
          selected === "All"
            ? "bg-[#171717] text-white"
            : "border border-[#E7E5E4] bg-white text-[#737373] hover:text-[#171717]"
        }`}
      >
        All categories
      </button>
    </div>
  );
}
