import uuid
from datetime import datetime
from decimal import Decimal
from typing import Any

from pydantic import BaseModel, ConfigDict, Field, field_serializer, field_validator


def parse_strict_int(value: Any, *, min_value: int) -> int:
    if isinstance(value, bool) or not isinstance(value, int):
        raise ValueError("Value must be a whole integer")
    if value < min_value:
        raise ValueError(f"Value must be at least {min_value}")
    return value


def ensure_aware_datetime(value: datetime) -> datetime:
    if value.tzinfo is None or value.utcoffset() is None:
        raise ValueError("Timestamp must include timezone information")
    return value


def clean_required_text(value: str, *, field_name: str, max_length: int) -> str:
    cleaned = value.strip()
    if not cleaned:
        raise ValueError(f"{field_name} cannot be blank")
    if len(cleaned) > max_length:
        raise ValueError(f"{field_name} must be at most {max_length} characters")
    return cleaned


class EventCreate(BaseModel):
    event_code: str
    name: str
    venue: str
    venue_id: uuid.UUID | None = None
    category: str = "Live Concerts"
    starts_at: datetime
    ticket_price: Decimal = Field(ge=Decimal("0.00"), max_digits=10, decimal_places=2)
    available_seats: int = 0
    zone_prices: dict[str, Decimal] | None = None
    poster_url: str | None = Field(default=None, max_length=500)
    description: str | None = None

    @field_validator("zone_prices")
    @classmethod
    def validate_zone_prices(
        cls, value: dict[str, Decimal] | None
    ) -> dict[str, Decimal] | None:
        if value is None:
            return None
        for zone_name, price in value.items():
            if price < Decimal("0.00"):
                raise ValueError(f"Zone price for {zone_name} cannot be negative")
        return value

    @field_validator("event_code")
    @classmethod
    def validate_event_code(cls, value: str) -> str:
        return clean_required_text(value, field_name="event_code", max_length=64)

    @field_validator("name")
    @classmethod
    def validate_name(cls, value: str) -> str:
        return clean_required_text(value, field_name="name", max_length=200)

    @field_validator("venue")
    @classmethod
    def validate_venue(cls, value: str) -> str:
        return clean_required_text(value, field_name="venue", max_length=200)

    @field_validator("category")
    @classmethod
    def validate_category(cls, value: str) -> str:
        return clean_required_text(value, field_name="category", max_length=80)

    @field_validator("starts_at")
    @classmethod
    def validate_starts_at(cls, value: datetime) -> datetime:
        return ensure_aware_datetime(value)

    @field_validator("available_seats", mode="before")
    @classmethod
    def validate_available_seats(cls, value: Any) -> int:
        return parse_strict_int(value, min_value=0)


class EventUpdate(BaseModel):
    event_code: str | None = None
    name: str | None = None
    venue: str | None = None
    category: str | None = None
    starts_at: datetime | None = None
    ticket_price: Decimal | None = Field(
        default=None, ge=Decimal("0.00"), max_digits=10, decimal_places=2
    )
    available_seats: int | None = None
    poster_url: str | None = Field(default=None, max_length=500)
    description: str | None = None

    @field_validator("event_code")
    @classmethod
    def validate_event_code(cls, value: str | None) -> str | None:
        if value is None:
            return None
        return clean_required_text(value, field_name="event_code", max_length=64)

    @field_validator("name")
    @classmethod
    def validate_name(cls, value: str | None) -> str | None:
        if value is None:
            return None
        return clean_required_text(value, field_name="name", max_length=200)

    @field_validator("venue")
    @classmethod
    def validate_venue(cls, value: str | None) -> str | None:
        if value is None:
            return None
        return clean_required_text(value, field_name="venue", max_length=200)

    @field_validator("category")
    @classmethod
    def validate_category(cls, value: str | None) -> str | None:
        if value is None:
            return None
        return clean_required_text(value, field_name="category", max_length=80)

    @field_validator("starts_at")
    @classmethod
    def validate_starts_at(cls, value: datetime | None) -> datetime | None:
        if value is None:
            return None
        return ensure_aware_datetime(value)

    @field_validator("available_seats", mode="before")
    @classmethod
    def validate_available_seats(cls, value: Any) -> int | None:
        if value is None:
            return None
        return parse_strict_int(value, min_value=0)


class AddSeatsRequest(BaseModel):
    seats: int

    @field_validator("seats", mode="before")
    @classmethod
    def validate_seats(cls, value: Any) -> int:
        return parse_strict_int(value, min_value=1)


class EventResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    event_code: str
    name: str
    venue: str
    venue_id: uuid.UUID | None = None
    category: str
    starts_at: datetime
    ticket_price: Decimal
    available_seats: int
    poster_url: str | None
    description: str | None
    created_at: datetime
    updated_at: datetime

    @field_serializer("ticket_price", when_used="json")
    def serialize_ticket_price(self, value: Decimal) -> float:
        return float(value)
