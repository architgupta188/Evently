import type { Event, SeatItem } from "../types/domain";

export function getCuratedPosterPath({
  eventCode,
  category,
}: {
  eventCode?: string;
  category?: string;
}): string {
  const code = (eventCode ?? "").toUpperCase();
  if (code === "CONCERT-102" || code.includes("JAZZ")) {
    return "/posters/concert-jazz.jpg";
  }
  if (code === "COMEDY-202" || code.includes("CROWD")) {
    return "/posters/comedy-crowd.jpg";
  }
  if (
    code.startsWith("COMEDY") ||
    (category ?? "").toLowerCase().includes("comedy")
  ) {
    return "/posters/comedy-standup.jpg";
  }
  return "/posters/concert-indie.jpg";
}

export function isTrendingEvent(event: Event): boolean {
  if (event.availableSeats <= 0) return false;
  const startsMs = new Date(event.startsAt).getTime();
  const daysAway = Number.isNaN(startsMs)
    ? Infinity
    : (startsMs - Date.now()) / (1000 * 60 * 60 * 24);
  return (daysAway > 0 && daysAway <= 19) || event.availableSeats <= 45;
}

export function getRecommendedEventIds({
  events,
  wishlistSet,
  bookedEventIds,
}: {
  events: Event[];
  wishlistSet: Set<string>;
  bookedEventIds: Set<string>;
}): Set<string> {
  const preferredCategories = new Set<string>();
  const preferredVenues = new Set<string>();

  for (const evt of events) {
    if (wishlistSet.has(evt.id) || bookedEventIds.has(evt.id)) {
      preferredCategories.add(evt.category.toLowerCase());
      preferredVenues.add(evt.venue.toLowerCase());
    }
  }

  const scored = events
    .filter((evt) => evt.availableSeats > 0)
    .map((evt) => {
      let score = 0;
      if (wishlistSet.has(evt.id)) score += 3;
      if (preferredCategories.has(evt.category.toLowerCase())) score += 4;
      if (preferredVenues.has(evt.venue.toLowerCase())) score += 2;
      if (isTrendingEvent(evt)) score += 2;
      if (evt.venueId) score += 1;
      const ms = new Date(evt.startsAt).getTime();
      if (!Number.isNaN(ms)) {
        const daysAway = Math.max(0, (ms - Date.now()) / (1000 * 60 * 60 * 24));
        score += Math.max(0, 30 - daysAway) * 0.05;
      }
      return { id: evt.id, score };
    })
    .sort((a, b) => b.score - a.score);

  return new Set(scored.slice(0, 2).map((item) => item.id));
}

export function findAdjacentSeats(
  seats: SeatItem[],
  count: number
): SeatItem[] | null {
  if (count <= 0) return null;

  const zonePriority: Record<string, number> = {
    Premium: 0,
    General: 1,
    VIP: 2,
  };

  const rows = new Map<string, SeatItem[]>();
  for (const seat of seats) {
    if (seat.status !== "available") continue;
    const key = `${zonePriority[seat.zoneType] ?? 9}|${seat.sectionId}|${seat.rowLabel}`;
    const list = rows.get(key) ?? [];
    list.push(seat);
    rows.set(key, list);
  }

  const sortedRowKeys = Array.from(rows.keys()).sort();
  for (const key of sortedRowKeys) {
    const rowSeats = (rows.get(key) ?? []).sort(
      (a, b) => a.seatNumber - b.seatNumber
    );
    let streak: SeatItem[] = [];
    for (const seat of rowSeats) {
      if (
        streak.length === 0 ||
        seat.seatNumber === streak[streak.length - 1].seatNumber + 1
      ) {
        streak.push(seat);
        if (streak.length === count) {
          return streak;
        }
      } else {
        streak = [seat];
      }
    }
  }

  return null;
}

function formatIcsUtc(date: Date): string {
  return date.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
}

function escapeIcsText(raw: string): string {
  return raw
    .replace(/\\/g, "\\\\")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,")
    .replace(/\n/g, "\\n");
}

export function buildIcsContent(event: {
  id: string;
  name: string;
  venue: string;
  startsAt: string;
  description?: string | null;
}): string {
  const start = new Date(event.startsAt);
  const validStart = Number.isNaN(start.getTime()) ? new Date() : start;
  const end = new Date(validStart.getTime() + 2 * 60 * 60 * 1000);
  const now = formatIcsUtc(new Date());

  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Evently//Live Ticket Booking//EN",
    "BEGIN:VEVENT",
    `UID:evently-${event.id}@evently.local`,
    `DTSTAMP:${now}`,
    `DTSTART:${formatIcsUtc(validStart)}`,
    `DTEND:${formatIcsUtc(end)}`,
    `SUMMARY:${escapeIcsText(event.name)}`,
    `LOCATION:${escapeIcsText(event.venue)}`,
    `DESCRIPTION:${escapeIcsText(
      event.description ?? `Evently booking reminder for ${event.name}`
    )}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");
}

export function downloadEventCalendarIcs(event: {
  id: string;
  name: string;
  venue: string;
  startsAt: string;
  description?: string | null;
}): void {
  const ics = buildIcsContent(event);
  const blob = new Blob([ics], { type: "text/calendar;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `${event.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.ics`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function buildGoogleCalendarUrl(event: {
  name: string;
  venue: string;
  startsAt: string;
  description?: string | null;
}): string {
  const start = new Date(event.startsAt);
  const validStart = Number.isNaN(start.getTime()) ? new Date() : start;
  const end = new Date(validStart.getTime() + 2 * 60 * 60 * 1000);
  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: event.name,
    location: event.venue,
    dates: `${formatIcsUtc(validStart)}/${formatIcsUtc(end)}`,
    details: event.description ?? `Booked via Evently at ${event.venue}`,
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}
