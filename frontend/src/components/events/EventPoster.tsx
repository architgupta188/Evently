import { resolvePosterUrl } from "../../services/api";
import { getCuratedPosterPath } from "../../utils/recommendations";

export function EventPoster({
  posterUrl,
  name,
  category,
  eventCode,
  className = "h-48 w-full",
}: {
  posterUrl: string | null;
  name: string;
  category?: string;
  eventCode?: string;
  className?: string;
}) {
  const uploaded = resolvePosterUrl(posterUrl);
  const src = uploaded ?? getCuratedPosterPath({ eventCode, category });

  return (
    <img
      src={src}
      alt={`${name} poster`}
      loading="lazy"
      className={`object-cover object-[50%_20%] ${className}`}
    />
  );
}
