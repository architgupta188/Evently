import { apiRequest } from "./api";
import { mapApiEvent, type ApiEvent } from "./eventService";
import type { AdminMetrics, Event } from "../types/domain";

interface ApiAdminMetrics {
  total_events: number;
  total_bookings: number;
  available_seats: number;
}

export interface EventFormInput {
  eventCode: string;
  name: string;
  venue: string;
  venueId?: string | null;
  category: string;
  startsAt: string;
  ticketPrice: number;
  availableSeats: number;
  zonePrices?: Record<string, number>;
  description?: string;
}

export async function getAdminDashboardMetrics(
  token: string
): Promise<AdminMetrics> {
  const raw = await apiRequest<ApiAdminMetrics>("/api/admin/dashboard", { token });
  return {
    totalEvents: raw.total_events,
    totalBookings: raw.total_bookings,
    availableSeats: raw.available_seats,
  };
}

export async function listAdminEvents(token: string): Promise<Event[]> {
  const rows = await apiRequest<ApiEvent[]>("/api/admin/events", { token });
  return rows.map(mapApiEvent);
}

export async function createEvent(
  input: EventFormInput,
  token: string
): Promise<Event> {
  const raw = await apiRequest<ApiEvent>("/api/events", {
    method: "POST",
    token,
    body: JSON.stringify({
      event_code: input.eventCode,
      name: input.name,
      venue: input.venue,
      venue_id: input.venueId || null,
      category: input.category,
      starts_at: input.startsAt,
      ticket_price: input.ticketPrice,
      available_seats: input.availableSeats,
      zone_prices: input.zonePrices ?? null,
      description: input.description || null,
    }),
  });
  return mapApiEvent(raw);
}

export async function updateEvent(
  eventId: string,
  input: EventFormInput,
  token: string
): Promise<Event> {
  const raw = await apiRequest<ApiEvent>(`/api/events/${eventId}`, {
    method: "PUT",
    token,
    body: JSON.stringify({
      event_code: input.eventCode,
      name: input.name,
      venue: input.venue,
      venue_id: input.venueId || null,
      category: input.category,
      starts_at: input.startsAt,
      ticket_price: input.ticketPrice,
      available_seats: input.availableSeats,
      zone_prices: input.zonePrices ?? null,
      description: input.description || null,
    }),
  });
  return mapApiEvent(raw);
}

export async function deleteEvent(eventId: string, token: string): Promise<void> {
  await apiRequest<void>(`/api/events/${eventId}`, {
    method: "DELETE",
    token,
  });
}

export async function addEventSeats(
  eventId: string,
  seats: number,
  token: string
): Promise<Event> {
  const raw = await apiRequest<ApiEvent>(`/api/events/${eventId}/add-seats`, {
    method: "POST",
    token,
    body: JSON.stringify({ seats }),
  });
  return mapApiEvent(raw);
}

export async function uploadEventPoster(
  eventId: string,
  file: File,
  token: string
): Promise<Event> {
  const formData = new FormData();
  formData.append("file", file);
  const raw = await apiRequest<ApiEvent>(`/api/events/${eventId}/poster`, {
    method: "POST",
    token,
    body: formData,
  });
  return mapApiEvent(raw);
}
