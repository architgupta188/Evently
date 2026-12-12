export type UserRole = "user" | "admin";
export type BookingStatus = "confirmed" | "cancelled";

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
}

export interface VenueSectionSummary {
  id: string;
  name: string;
  zoneType: string;
  priceMultiplier: number;
  colorHex: string;
  seatCount: number;
}

export interface VenueTemplate {
  id: string;
  name: string;
  city: string | null;
  stageLabel: string;
  layoutType: string;
  totalSeats: number;
  sections: VenueSectionSummary[];
}

export interface EventSectionAvailability {
  id: string;
  name: string;
  zoneType: string;
  colorHex: string;
  availableCount: number;
  totalCount: number;
  minPrice: number;
  maxPrice: number;
}

export interface SeatItem {
  id: string;
  seatId: string;
  sectionId: string;
  sectionName: string;
  zoneType: string;
  colorHex: string;
  rowLabel: string;
  seatNumber: number;
  label: string;
  price: number;
  status: "available" | "booked" | "locked";
  posX: number;
  posY: number;
  posZ: number;
  viewAngle?: number | null;
  stageDistance?: number | null;
  lockedByMe?: boolean;
  lockExpiresAt?: string | null;
}

export interface SeatLockData {
  lockId: string;
  eventId: string;
  seatIds: string[];
  expiresAt: string;
  remainingSeconds: number;
  status: string;
}

export interface SeatPreviewData {
  seatId: string;
  label: string;
  section: string;
  zoneType: string;
  row: string;
  seatNumber: string;
  price: number;
  status: string;
  posX: number;
  posY: number;
  posZ: number;
  stageDistance: number | null;
  viewAngle: number | null;
}

export interface EventSeatsResponse {
  eventId: string;
  venueName: string;
  stageLabel: string;
  layoutType: string;
  totalSeats: number;
  availableSeats: number;
  bookedSeats: number;
  sections: EventSectionAvailability[];
  seats: SeatItem[];
}

export interface Event {
  id: string;
  eventCode: string;
  name: string;
  venue: string;
  venueId?: string | null;
  category: string;
  startsAt: string;
  ticketPrice: number;
  availableSeats: number;
  posterUrl: string | null;
  description?: string | null;
}

export interface BookingSeatItem {
  eventSeatId: string;
  label: string;
  sectionName: string;
  zoneType: string;
  price: number;
}

export interface Booking {
  id: string;
  eventId: string;
  eventName: string;
  eventCode?: string;
  venue?: string;
  eventStartsAt?: string;
  tickets: number;
  unitPriceAtBooking: number;
  totalPrice: number;
  bookedAt: string;
  status: BookingStatus;
  seats?: BookingSeatItem[];
  qrPayload?: string;
}

export type WaitlistStatusType =
  | "waiting"
  | "notified"
  | "fulfilled"
  | "cancelled"
  | "expired";

export interface WaitlistEntryData {
  id: string;
  eventId: string;
  eventName: string;
  eventStartsAt: string;
  venue: string;
  userId: string;
  userEmail: string;
  preferredSectionId?: string | null;
  preferredSection: string;
  ticketQuantity: number;
  status: WaitlistStatusType;
  message: string;
  createdAt: string;
  updatedAt: string;
  notifiedAt?: string | null;
  expiresAt?: string | null;
}

export interface NotificationItem {
  id: string;
  userId: string;
  eventId?: string | null;
  eventName?: string | null;
  waitlistEntryId?: string | null;
  type: string;
  title: string;
  message: string;
  isRead: boolean;
  createdAt: string;
}

export interface AdminMetrics {
  totalEvents: number;
  totalBookings: number;
  availableSeats: number;
}

export interface EventSearchFilters {
  name?: string;
  venue?: string;
  category?: string;
  startDate?: string;
  endDate?: string;
  minPrice?: string;
  maxPrice?: string;
}
