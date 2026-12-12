import { apiRequest } from "./api";
import type {
  Event,
  EventSearchFilters,
  EventSeatsResponse,
  SeatPreviewData,
  VenueTemplate,
} from "../types/domain";

export interface ApiEvent {
  id: string;
  event_code: string;
  name: string;
  venue: string;
  venue_id?: string | null;
  category: string;
  starts_at: string;
  ticket_price: number;
  available_seats: number;
  poster_url: string | null;
  description?: string | null;
}

interface ApiVenueSection {
  id: string;
  name: string;
  zone_type: string;
  price_multiplier: number;
  color_hex: string;
  seat_count: number;
}

interface ApiVenue {
  id: string;
  name: string;
  city: string | null;
  stage_label: string;
  layout_type: string;
  total_seats: number;
  sections: ApiVenueSection[];
}

interface ApiEventSeats {
  event_id: string;
  venue_name: string;
  stage_label: string;
  layout_type: string;
  total_seats: number;
  available_seats: number;
  booked_seats: number;
  sections: Array<{
    id: string;
    name: string;
    zone_type: string;
    color_hex: string;
    available_count: number;
    total_count: number;
    min_price: number;
    max_price: number;
  }>;
  seats: Array<{
    id: string;
    seat_id: string;
    section_id: string;
    section_name: string;
    zone_type: string;
    color_hex: string;
    row_label: string;
    seat_number: number;
    label: string;
    price: number;
    status: "available" | "booked" | "locked";
    pos_x: number;
    pos_y: number;
    pos_z: number;
    view_angle?: number | null;
    stage_distance?: number | null;
    locked_by_me?: boolean;
    lock_expires_at?: string | null;
  }>;
}

interface ApiSeatPreview {
  seat_id: string;
  label: string;
  section: string;
  zone_type: string;
  row: string;
  seat_number: string;
  price: number;
  status: string;
  pos_x: number;
  pos_y: number;
  pos_z: number;
  stage_distance: number | null;
  view_angle: number | null;
}

export function mapApiEvent(raw: ApiEvent): Event {
  return {
    id: raw.id,
    eventCode: raw.event_code,
    name: raw.name,
    venue: raw.venue,
    venueId: raw.venue_id ?? null,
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

export async function listVenues(): Promise<VenueTemplate[]> {
  const items = await apiRequest<ApiVenue[]>("/api/venues");
  return items.map((v) => ({
    id: v.id,
    name: v.name,
    city: v.city,
    stageLabel: v.stage_label,
    layoutType: v.layout_type,
    totalSeats: v.total_seats,
    sections: v.sections.map((s) => ({
      id: s.id,
      name: s.name,
      zoneType: s.zone_type,
      priceMultiplier: Number(s.price_multiplier),
      colorHex: s.color_hex,
      seatCount: s.seat_count,
    })),
  }));
}

export async function getEventSeats(
  eventId: string,
  token?: string
): Promise<EventSeatsResponse> {
  const raw = await apiRequest<ApiEventSeats>(
    `/api/events/${eventId}/seats`,
    token ? { token } : {}
  );
  return mapEventSeatsResponse(raw);
}

export async function getEventSeatAvailability(
  eventId: string,
  token?: string
): Promise<EventSeatsResponse> {
  const raw = await apiRequest<ApiEventSeats>(
    `/api/events/${eventId}/seats/availability`,
    token ? { token } : {}
  );
  return mapEventSeatsResponse(raw);
}

function mapEventSeatsResponse(raw: ApiEventSeats): EventSeatsResponse {
  return {
    eventId: raw.event_id,
    venueName: raw.venue_name,
    stageLabel: raw.stage_label,
    layoutType: raw.layout_type,
    totalSeats: raw.total_seats,
    availableSeats: raw.available_seats,
    bookedSeats: raw.booked_seats,
    sections: raw.sections.map((sec) => ({
      id: sec.id,
      name: sec.name,
      zoneType: sec.zone_type,
      colorHex: sec.color_hex,
      availableCount: sec.available_count,
      totalCount: sec.total_count,
      minPrice: Number(sec.min_price),
      maxPrice: Number(sec.max_price),
    })),
    seats: raw.seats.map((seat) => ({
      id: seat.id,
      seatId: seat.seat_id,
      sectionId: seat.section_id,
      sectionName: seat.section_name,
      zoneType: seat.zone_type,
      colorHex: seat.color_hex,
      rowLabel: seat.row_label,
      seatNumber: seat.seat_number,
      label: seat.label,
      price: Number(seat.price),
      status: seat.status,
      posX: seat.pos_x,
      posY: seat.pos_y,
      posZ: seat.pos_z,
      viewAngle: seat.view_angle ?? null,
      stageDistance: seat.stage_distance ?? null,
      lockedByMe: Boolean(seat.locked_by_me),
      lockExpiresAt: seat.lock_expires_at ?? null,
    })),
  };
}

export async function getSeatPreview(
  eventId: string,
  seatId: string
): Promise<SeatPreviewData> {
  const raw = await apiRequest<ApiSeatPreview>(
    `/api/events/${eventId}/seats/${seatId}/preview`
  );
  return {
    seatId: raw.seat_id,
    label: raw.label,
    section: raw.section,
    zoneType: raw.zone_type,
    row: raw.row,
    seatNumber: raw.seat_number,
    price: Number(raw.price),
    status: raw.status,
    posX: raw.pos_x,
    posY: raw.pos_y,
    posZ: raw.pos_z,
    stageDistance: raw.stage_distance,
    viewAngle: raw.view_angle,
  };
}
