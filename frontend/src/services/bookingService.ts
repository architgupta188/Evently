import { apiRequest } from "./api";
import type { Booking, BookingStatus } from "../types/domain";

interface ApiBookingSeat {
  event_seat_id: string;
  label: string;
  section_name: string;
  zone_type: string;
  price: number;
}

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
  seats?: ApiBookingSeat[];
  qr_payload?: string;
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
    seats: (raw.seats ?? []).map((s) => ({
      eventSeatId: s.event_seat_id,
      label: s.label,
      sectionName: s.section_name,
      zoneType: s.zone_type,
      price: Number(s.price),
    })),
    qrPayload: raw.qr_payload,
  };
}

export type BookPayload =
  | number
  | { tickets?: number; seatIds?: string[]; lockId?: string };

export async function bookTickets(
  eventId: string,
  payload: BookPayload,
  token: string
): Promise<Booking> {
  const body =
    typeof payload === "number"
      ? { tickets: payload }
      : payload.seatIds && payload.seatIds.length > 0
        ? {
            seat_ids: payload.seatIds,
            ...(payload.lockId ? { lock_id: payload.lockId } : {}),
          }
        : { tickets: payload.tickets };

  const raw = await apiRequest<ApiBooking>(`/api/events/${eventId}/book`, {
    method: "POST",
    token,
    body: JSON.stringify(body),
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
