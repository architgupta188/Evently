import { apiRequest } from "./api";
import type { Booking, BookingStatus } from "../types/domain";

interface ApiBooking {
  id: string;
  event_id: string;
  event_name: string;
  event_code: string;
  venue: string;
  event_starts_at: string;
  tickets: number;
  unit_price_at_booking: number;
  total_price: number;
  booked_at: string;
  status: BookingStatus;
}

function mapApiBooking(raw: ApiBooking): Booking {
  return {
    id: raw.id,
    eventId: raw.event_id,
    eventName: raw.event_name,
    eventCode: raw.event_code,
    venue: raw.venue,
    eventStartsAt: raw.event_starts_at,
    tickets: raw.tickets,
    unitPriceAtBooking: Number(raw.unit_price_at_booking),
    totalPrice: Number(raw.total_price),
    bookedAt: raw.booked_at,
    status: raw.status,
  };
}

export async function bookTickets(
  eventId: string,
  tickets: number,
  token: string
): Promise<Booking> {
  const raw = await apiRequest<ApiBooking>(`/api/events/${eventId}/book`, {
    method: "POST",
    token,
    body: JSON.stringify({ tickets }),
  });
  return mapApiBooking(raw);
}

export async function listMyBookings(token: string): Promise<Booking[]> {
  const rows = await apiRequest<ApiBooking[]>("/api/bookings/me", { token });
  return rows.map(mapApiBooking);
}

export async function getBookingById(
  bookingId: string,
  token: string
): Promise<Booking> {
  const raw = await apiRequest<ApiBooking>(`/api/bookings/${bookingId}`, { token });
  return mapApiBooking(raw);
}

export async function cancelBooking(
  bookingId: string,
  token: string
): Promise<Booking> {
  const raw = await apiRequest<ApiBooking>(`/api/bookings/${bookingId}/cancel`, {
    method: "POST",
    token,
  });
  return mapApiBooking(raw);
}
