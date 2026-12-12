import { apiRequest } from "./api";
import type { SeatLockData } from "../types/domain";

interface ApiSeatLock {
  lock_id: string;
  event_id: string;
  seat_ids: string[];
  expires_at: string;
  remaining_seconds: number;
  status: string;
}

function mapApiLock(raw: ApiSeatLock): SeatLockData {
  return {
    lockId: raw.lock_id,
    eventId: raw.event_id,
    seatIds: raw.seat_ids,
    expiresAt: raw.expires_at,
    remainingSeconds: raw.remaining_seconds,
    status: raw.status,
  };
}

export async function acquireSeatLock(
  eventId: string,
  seatIds: string[],
  token: string
): Promise<SeatLockData> {
  const raw = await apiRequest<ApiSeatLock>(
    `/api/events/${eventId}/seat-locks`,
    {
      method: "POST",
      token,
      body: JSON.stringify({ seat_ids: seatIds }),
    }
  );
  return mapApiLock(raw);
}

export async function listMySeatLocks(token: string): Promise<SeatLockData[]> {
  const rows = await apiRequest<ApiSeatLock[]>("/api/seat-locks/me", { token });
  return rows.map(mapApiLock);
}

export async function releaseSeatLock(
  lockId: string,
  token: string
): Promise<void> {
  await apiRequest(`/api/seat-locks/${lockId}`, {
    method: "DELETE",
    token,
  });
}
