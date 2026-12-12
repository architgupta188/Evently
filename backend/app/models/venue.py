import uuid
from datetime import datetime
from decimal import Decimal

from sqlalchemy import (
    Boolean,
    CheckConstraint,
    DateTime,
    Float,
    ForeignKey,
    Index,
    Integer,
    Numeric,
    String,
    UniqueConstraint,
    Uuid,
    func,
    text,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


class Venue(Base):
    __tablename__ = "venues"

    id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4
    )
    name: Mapped[str] = mapped_column(
        String(150), unique=True, index=True, nullable=False
    )
    city: Mapped[str | None] = mapped_column(String(120), nullable=True)
    stage_label: Mapped[str] = mapped_column(
        String(80), nullable=False, default="MAIN STAGE", server_default="MAIN STAGE"
    )
    layout_type: Mapped[str] = mapped_column(
        String(40), nullable=False, default="arena", server_default="arena"
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )

    sections = relationship(
        "SeatingSection",
        back_populates="venue",
        cascade="all, delete-orphan",
        order_by="SeatingSection.display_order",
    )


class SeatingSection(Base):
    __tablename__ = "seating_sections"
    __table_args__ = (
        UniqueConstraint("venue_id", "name", name="venue_section_name"),
        CheckConstraint("price_multiplier > 0", name="multiplier_positive"),
    )

    id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4
    )
    venue_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("venues.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    name: Mapped[str] = mapped_column(String(80), nullable=False)
    zone_type: Mapped[str] = mapped_column(String(40), nullable=False)
    price_multiplier: Mapped[Decimal] = mapped_column(
        Numeric(6, 2), nullable=False, default=Decimal("1.00"), server_default="1.00"
    )
    color_hex: Mapped[str] = mapped_column(
        String(16), nullable=False, default="#F97316", server_default="#F97316"
    )
    display_order: Mapped[int] = mapped_column(
        Integer, nullable=False, default=0, server_default="0"
    )

    venue = relationship("Venue", back_populates="sections")
    seats = relationship(
        "Seat",
        back_populates="section",
        cascade="all, delete-orphan",
        order_by="Seat.row_label, Seat.seat_number",
    )


class Seat(Base):
    __tablename__ = "seats"
    __table_args__ = (
        UniqueConstraint(
            "section_id", "row_label", "seat_number", name="section_row_seat"
        ),
        CheckConstraint("seat_number >= 1", name="seat_number_positive"),
    )

    id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4
    )
    section_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("seating_sections.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    row_label: Mapped[str] = mapped_column(String(16), nullable=False)
    seat_number: Mapped[int] = mapped_column(Integer, nullable=False)
    label: Mapped[str] = mapped_column(String(32), nullable=False)
    pos_x: Mapped[float] = mapped_column(Float, nullable=False)
    pos_y: Mapped[float] = mapped_column(Float, nullable=False, default=0.0)
    pos_z: Mapped[float] = mapped_column(Float, nullable=False)
    view_angle: Mapped[float | None] = mapped_column(Float, nullable=True)
    stage_distance: Mapped[float | None] = mapped_column(Float, nullable=True)

    section = relationship("SeatingSection", back_populates="seats")


class EventSeat(Base):
    __tablename__ = "event_seats"
    __table_args__ = (
        UniqueConstraint("event_id", "seat_id", name="event_seat_unique"),
        CheckConstraint("price >= 0", name="price_non_negative"),
        CheckConstraint("status IN ('available', 'booked')", name="status_valid"),
    )

    id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4
    )
    event_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("events.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    seat_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("seats.id", ondelete="RESTRICT"),
        nullable=False,
        index=True,
    )
    price: Mapped[Decimal] = mapped_column(Numeric(10, 2), nullable=False)
    status: Mapped[str] = mapped_column(
        String(20),
        nullable=False,
        default="available",
        server_default="available",
        index=True,
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        server_default=func.now(),
        onupdate=func.now(),
    )

    event = relationship("Event", back_populates="event_seats")
    seat = relationship("Seat")


class BookingSeat(Base):
    __tablename__ = "booking_seats"
    __table_args__ = (
        CheckConstraint("seat_price_at_booking >= 0", name="seat_price_non_negative"),
        Index(
            "uq_active_booking_seat",
            "event_seat_id",
            unique=True,
            postgresql_where=text("is_active = true"),
        ),
    )

    id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4
    )
    booking_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("bookings.id", ondelete="RESTRICT"),
        nullable=False,
        index=True,
    )
    event_seat_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("event_seats.id", ondelete="RESTRICT"),
        nullable=False,
        index=True,
    )
    seat_price_at_booking: Mapped[Decimal] = mapped_column(
        Numeric(10, 2), nullable=False
    )
    is_active: Mapped[bool] = mapped_column(
        Boolean, nullable=False, default=True, server_default=text("true")
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )

    booking = relationship("Booking", back_populates="booking_seats")
    event_seat = relationship("EventSeat")
