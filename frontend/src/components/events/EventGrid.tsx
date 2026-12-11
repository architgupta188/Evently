import type { Event } from "../../types/domain";
import { EventCard } from "./EventCard";

export function EventGrid({
  events,
  recommendedIds,
}: {
  events: Event[];
  recommendedIds?: Set<string>;
}) {
  return (
    <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {events.map((event) => (
        <EventCard
          key={event.id}
          event={event}
          recommended={recommendedIds?.has(event.id) ?? false}
        />
      ))}
    </div>
  );
}
