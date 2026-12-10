import uuid
from datetime import datetime
from decimal import Decimal
from typing import Any

from pydantic import BaseModel, field_serializer, field_validator

from app.models.booking import Booking
from app.schemas.event import parse_strict_int


class BookingCreate(BaseModel):
    tickets: int

    @field_validator("tickets", mode="before")
    @classmethod
    def validate_tickets(cls, value: Any) -> int:
        return parse_strict_int(value, min_value=1)


class BookingResponse(BaseModel):
    id: uuid.UUID
    event_id: uuid.UUID
    event_name: str
    event_code: str
    venue: str
    event_starts_at: datetime
    tickets: int
    unit_price_at_booking: Decimal
    total_price: Decimal
    status: str
    booked_at: datetime

    @field_serializer("unit_price_at_booking", "total_price", when_used="json")
    def serialize_decimal(self, value: Decimal) -> float:
        return float(value)


def to_booking_response(booking: Booking) -> BookingResponse:
    return BookingResponse(
        id=booking.id,
        event_id=booking.event_id,
        event_name=booking.event.name,
        event_code=booking.event.event_code,
        venue=booking.event.venue,
        event_starts_at=booking.event.starts_at,
        tickets=booking.tickets,
        unit_price_at_booking=booking.unit_price_at_booking,
        total_price=booking.total_price,
        status=booking.status,
        booked_at=booking.booked_at,
    )
