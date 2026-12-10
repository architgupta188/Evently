import { Mic, Music } from "lucide-react";
import { resolvePosterUrl } from "../../services/api";

export function EventPoster({
  posterUrl,
  name,
  category,
  className = "h-48 w-full",
}: {
  posterUrl: string | null;
  name: string;
  category?: string;
  className?: string;
}) {
  const resolved = resolvePosterUrl(posterUrl);

  if (resolved) {
    return (
      <img
        src={resolved}
        alt={`${name} poster`}
        className={`object-cover ${className}`}
      />
    );
  }

  const isComedy = category?.toLowerCase().includes("comedy");

  return (
    <div
      className={`flex flex-col items-center justify-center ${
        isComedy
          ? "bg-gradient-to-br from-amber-50 via-stone-100 to-orange-100 text-[#EA580C]"
          : "bg-gradient-to-br from-orange-50 via-stone-100 to-orange-100 text-[#F97316]"
      } ${className}`}
      aria-hidden="true"
    >
      {isComedy ? (
        <Mic className="h-9 w-9 opacity-80" />
      ) : (
        <Music className="h-9 w-9 opacity-80" />
      )}
      <span className="mt-2 text-xs font-semibold uppercase tracking-widest text-[#737373]">
        {isComedy ? "Stand-up Comedy" : "Live Concert"}
      </span>
    </div>
  );
}
