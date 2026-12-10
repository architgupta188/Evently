import { Music } from "lucide-react";
import { resolvePosterUrl } from "../../services/api";

export function EventPoster({
  posterUrl,
  name,
  className = "h-48 w-full",
}: {
  posterUrl: string | null;
  name: string;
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

  return (
    <div
      className={`flex flex-col items-center justify-center bg-gradient-to-br from-orange-50 via-stone-100 to-orange-100 text-[#F97316] ${className}`}
      aria-hidden="true"
    >
      <Music className="h-9 w-9 opacity-80" />
      <span className="mt-2 text-xs font-semibold uppercase tracking-widest text-[#737373]">
        Live Concert
      </span>
    </div>
  );
}
