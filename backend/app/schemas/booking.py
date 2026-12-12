import uuid
from datetime import datetime
from decimal import Decimal
from typing import Any

from pydantic import BaseModel, field_serializer, field_validator, model_validator

from app.models.booking import Booking
from app.schemas.event import parse_strict_int


class BookingCreate(BaseModel):
    tickets: int | None = None
    seat_ids: list[uuid.UUID] | None = None
    lock_id: uuid.UUID | None = None

    @field_validator("tickets", mode="before")
    @classmethod
    def validate_tickets(cls, value: Any) -> int | None:
        if value is None:
            return None
        return parse_strict_int(value, min_value=1)

    @model_validator(mode="after")
    def validate_choice(self) -> "BookingCreate":
        if self.seat_ids is not None:
            if len(self.seat_ids) == 0:
                raise ValueError("Select at least one seat")
            if len(set(self.seat_ids)) != len(self.seat_ids):
                raise ValueError("Duplicate seat IDs are not allowed")

        has_tickets = self.tickets is not None
        has_seats = self.seat_ids is not None
        if has_tickets == has_seats:
            raise ValueError("Provide either tickets or seat_ids")
        return self


class BookingSeatResponse(BaseModel):
    event_seat_id: uuid.UUID
    label: str
    section_name: str
    zone_type: str
    price: Decimal

    @field_serializer("price", when_used="json")
    def serialize_price(self, value: Decimal) -> float:
        return float(value)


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
    seats: list[BookingSeatResponse] = []
    qr_payload: str

    @field_serializer("unit_price_at_booking", "total_price", when_used="json")
    def serialize_decimal(self, value: Decimal) -> float:
        return float(value)


def to_booking_response(booking: Booking) -> BookingResponse:
    seats_out: list[BookingSeatResponse] = []
    for bs in getattr(booking, "booking_seats", []) or []:
        seat_obj = bs.event_seat.seat
        section_obj = seat_obj.section
        seats_out.append(
            BookingSeatResponse(
                event_seat_id=bs.event_seat_id,
                label=seat_obj.label,
                section_name=section_obj.name,
                zone_type=section_obj.zone_type,
                price=bs.seat_price_at_booking,
            )
        )
    seats_out.sort(key=lambda s: s.label)

    seat_labels = (
        ",".join(s.label for s in seats_out) if seats_out else f"QTY-{booking.tickets}"
    )
    qr_payload = (
        f"EVENTLY|booking:{booking.id}|event:{booking.event.event_code}"
        f"|status:{booking.status}|seats:{seat_labels}"
    )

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
        seats=seats_out,
        qr_payload=qr_payload,
    )
