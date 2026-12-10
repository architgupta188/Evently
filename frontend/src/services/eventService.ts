import { apiRequest } from "./api";
import type { Event, EventSearchFilters } from "../types/domain";

export interface ApiEvent {
  id: string;
  event_code: string;
  name: string;
  venue: string;
  category: string;
  starts_at: string;
  ticket_price: number;
  available_seats: number;
  poster_url: string | null;
  description?: string | null;
}

export function mapApiEvent(raw: ApiEvent): Event {
  return {
    id: raw.id,
    eventCode: raw.event_code,
    name: raw.name,
    venue: raw.venue,
    category: raw.category,
    startsAt: raw.starts_at,
    ticketPrice: Number(raw.ticket_price),
    availableSeats: raw.available_seats,
    posterUrl: raw.poster_url,
    description: raw.description,
  };
}

export async function listUpcomingEvents(): Promise<Event[]> {
  const items = await apiRequest<ApiEvent[]>("/api/events");
  return items.map(mapApiEvent);
}

export async function searchEvents(filters: EventSearchFilters): Promise<Event[]> {
  const params = new URLSearchParams();
  if (filters.name?.trim()) params.set("name", filters.name.trim());
  if (filters.venue?.trim()) params.set("venue", filters.venue.trim());
  if (filters.category?.trim() && filters.category !== "All") {
    params.set("category", filters.category.trim());
  }
  if (filters.startDate?.trim()) params.set("start_date", filters.startDate.trim());
  if (filters.endDate?.trim()) params.set("end_date", filters.endDate.trim());
  if (filters.minPrice?.trim()) params.set("min_price", filters.minPrice.trim());
  if (filters.maxPrice?.trim()) params.set("max_price", filters.maxPrice.trim());

  const query = params.toString();
  const path = query ? `/api/events/search?${query}` : "/api/events/search";
  const items = await apiRequest<ApiEvent[]>(path);
  return items.map(mapApiEvent);
}

export async function getEventById(eventId: string): Promise<Event> {
  const item = await apiRequest<ApiEvent>(`/api/events/${eventId}`);
  return mapApiEvent(item);
}
