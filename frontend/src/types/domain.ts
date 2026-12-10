export type UserRole = "user" | "admin";
export type BookingStatus = "confirmed" | "cancelled";

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
}

export interface Event {
  id: string;
  eventCode: string;
  name: string;
  venue: string;
  category: string;
  startsAt: string;
  ticketPrice: number;
  availableSeats: number;
  posterUrl: string | null;
  description?: string | null;
}

export interface Booking {
  id: string;
  eventId: string;
  eventName: string;
  tickets: number;
  unitPriceAtBooking: number;
  totalPrice: number;
  bookedAt: string;
  status: BookingStatus;
}
