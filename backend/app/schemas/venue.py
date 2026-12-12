import uuid
from datetime import datetime
from decimal import Decimal

from pydantic import BaseModel, field_serializer


class SeatingSectionSummary(BaseModel):
    id: uuid.UUID
    name: str
    zone_type: str
    price_multiplier: Decimal
    color_hex: str
    seat_count: int

    @field_serializer("price_multiplier", when_used="json")
    def serialize_multiplier(self, value: Decimal) -> float:
        return float(value)


class VenueResponse(BaseModel):
    id: uuid.UUID
    name: str
    city: str | None
    stage_label: str
    layout_type: str
    total_seats: int
    sections: list[SeatingSectionSummary]


class EventSectionAvailability(BaseModel):
    id: uuid.UUID
    name: str
    zone_type: str
    color_hex: str
    available_count: int
    total_count: int
    min_price: Decimal
    max_price: Decimal

    @field_serializer("min_price", "max_price", when_used="json")
    def serialize_prices(self, value: Decimal) -> float:
        return float(value)


class EventSeatItem(BaseModel):
    id: uuid.UUID
    seat_id: uuid.UUID
    section_id: uuid.UUID
    section_name: str
    zone_type: str
    color_hex: str
    row_label: str
    seat_number: int
    label: str
    price: Decimal
    status: str
    pos_x: float
    pos_y: float
    pos_z: float
    view_angle: float | None = None
    stage_distance: float | None = None
    locked_by_me: bool = False
    lock_expires_at: datetime | None = None

    @field_serializer("price", when_used="json")
    def serialize_price(self, value: Decimal) -> float:
        return float(value)


class SeatPreviewResponse(BaseModel):
    seat_id: uuid.UUID
    label: str
    section: str
    zone_type: str
    row: str
    seat_number: str
    price: Decimal
    status: str
    pos_x: float
    pos_y: float
    pos_z: float
    stage_distance: float | None = None
    view_angle: float | None = None

    @field_serializer("price", when_used="json")
    def serialize_price(self, value: Decimal) -> float:
        return float(value)


class EventSeatsResponse(BaseModel):
    event_id: uuid.UUID
    venue_name: str
    stage_label: str
    layout_type: str
    total_seats: int
    available_seats: int
    booked_seats: int
    sections: list[EventSectionAvailability]
    seats: list[EventSeatItem]
