import { apiRequest } from "./api";
import type { NotificationItem, WaitlistEntryData, WaitlistStatusType } from "../types/domain";

interface ApiWaitlistEntry {
  id: string;
  event_id: string;
  event_name: string;
  event_starts_at: string;
  venue: string;
  user_id: string;
  user_email: string;
  preferred_section_id: string | null;
  preferred_section: string;
  ticket_quantity: number;
  status: WaitlistStatusType;
  message: string;
  created_at: string;
  updated_at: string;
  notified_at: string | null;
  expires_at: string | null;
}

interface ApiNotification {
  id: string;
  user_id: string;
  event_id: string | null;
  event_name: string | null;
  waitlist_entry_id: string | null;
  type: string;
  title: string;
  message: string;
  is_read: boolean;
  created_at: string;
}

function mapWaitlistEntry(raw: ApiWaitlistEntry): WaitlistEntryData {
  return {
    id: raw.id,
    eventId: raw.event_id,
    eventName: raw.event_name,
    eventStartsAt: raw.event_starts_at,
    venue: raw.venue,
    userId: raw.user_id,
    userEmail: raw.user_email,
    preferredSectionId: raw.preferred_section_id,
    preferredSection: raw.preferred_section,
    ticketQuantity: raw.ticket_quantity,
    status: raw.status,
    message: raw.message,
    createdAt: raw.created_at,
    updatedAt: raw.updated_at,
    notifiedAt: raw.notified_at,
    expiresAt: raw.expires_at,
  };
}

function mapNotification(raw: ApiNotification): NotificationItem {
  return {
    id: raw.id,
    userId: raw.user_id,
    eventId: raw.event_id,
    eventName: raw.event_name,
    waitlistEntryId: raw.waitlist_entry_id,
    type: raw.type,
    title: raw.title,
    message: raw.message,
    isRead: raw.is_read,
    createdAt: raw.created_at,
  };
}

export async function joinEventWaitlist(
  eventId: string,
  payload: { preferredSection: string; ticketQuantity: number },
  token: string
): Promise<WaitlistEntryData> {
  const raw = await apiRequest<ApiWaitlistEntry>(
    `/api/events/${eventId}/waitlist`,
    {
      method: "POST",
      token,
      body: JSON.stringify({
        preferred_section: payload.preferredSection,
        ticket_quantity: payload.ticketQuantity,
      }),
    }
  );
  return mapWaitlistEntry(raw);
}

export async function listMyWaitlist(token: string): Promise<WaitlistEntryData[]> {
  const rows = await apiRequest<ApiWaitlistEntry[]>("/api/waitlist/me", { token });
  return rows.map(mapWaitlistEntry);
}

export async function getWaitlistEntry(
  entryId: string,
  token: string
): Promise<WaitlistEntryData> {
  const raw = await apiRequest<ApiWaitlistEntry>(`/api/waitlist/${entryId}`, {
    token,
  });
  return mapWaitlistEntry(raw);
}

export async function cancelWaitlistEntry(
  entryId: string,
  token: string
): Promise<void> {
  await apiRequest(`/api/waitlist/${entryId}`, {
    method: "DELETE",
    token,
  });
}

export async function listMyNotifications(
  token: string
): Promise<NotificationItem[]> {
  const rows = await apiRequest<ApiNotification[]>("/api/notifications/me", {
    token,
  });
  return rows.map(mapNotification);
}

export async function markNotificationRead(
  notificationId: string,
  token: string
): Promise<NotificationItem> {
  const raw = await apiRequest<ApiNotification>(
    `/api/notifications/${notificationId}/read`,
    {
      method: "PATCH",
      token,
    }
  );
  return mapNotification(raw);
}
