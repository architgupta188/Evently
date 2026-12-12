from datetime import datetime
import uuid

from pydantic import BaseModel, Field


class WaitlistJoinRequest(BaseModel):
    preferred_section: str = Field(default="Any", max_length=60)
    preferred_section_id: uuid.UUID | None = None
    ticket_quantity: int = Field(default=1, ge=1, le=4)


class WaitlistEntryResponse(BaseModel):
    id: uuid.UUID
    event_id: uuid.UUID
    event_name: str
    event_starts_at: datetime
    venue: str
    user_id: uuid.UUID
    user_email: str
    preferred_section_id: uuid.UUID | None = None
    preferred_section: str
    ticket_quantity: int
    status: str
    message: str
    created_at: datetime
    updated_at: datetime
    notified_at: datetime | None = None
    expires_at: datetime | None = None


class WaitlistCancelResponse(BaseModel):
    id: uuid.UUID
    status: str


class WaitlistProcessResponse(BaseModel):
    event_id: uuid.UUID
    expired_notifications: int
    notified_entries: int


class NotificationResponse(BaseModel):
    id: uuid.UUID
    user_id: uuid.UUID
    event_id: uuid.UUID | None = None
    event_name: str | None = None
    waitlist_entry_id: uuid.UUID | None = None
    type: str
    title: str
    message: str
    is_read: bool
    created_at: datetime
