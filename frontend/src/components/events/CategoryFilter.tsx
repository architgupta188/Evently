export function CategoryFilter({
  categories,
  selected,
  onSelect,
}: {
  categories: string[];
  selected: string;
  onSelect: (category: string) => void;
}) {
  const uniqueOptions = Array.from(
    new Set(["Concert", ...categories.filter(Boolean)])
  );

  return (
    <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Event categories">
      {uniqueOptions.map((cat) => {
        const active = selected === cat;
        const label = cat === "Concert" ? "Concerts" : cat;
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
            {label}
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
