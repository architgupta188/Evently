from datetime import datetime
import uuid

from pydantic import BaseModel, field_validator


class SeatLockCreate(BaseModel):
    seat_ids: list[uuid.UUID]

    @field_validator("seat_ids")
    @classmethod
    def validate_seat_ids(cls, value: list[uuid.UUID]) -> list[uuid.UUID]:
        if len(value) == 0:
            raise ValueError("Select at least one seat to lock")
        if len(set(value)) != len(value):
            raise ValueError("Duplicate seat IDs are not allowed")
        return value


class SeatLockResponse(BaseModel):
    lock_id: uuid.UUID
    event_id: uuid.UUID
    seat_ids: list[uuid.UUID]
    expires_at: datetime
    remaining_seconds: int
    status: str


class SeatLockReleaseResponse(BaseModel):
    lock_id: uuid.UUID
    released_seat_ids: list[uuid.UUID]
    status: str
