import uuid
from datetime import UTC, datetime
from decimal import Decimal

from sqlalchemy import select
from sqlalchemy.orm import Session, joinedload

from app.core.exceptions import (
    AuthorizationError,
    BusinessRuleError,
    ConflictError,
    NotFoundError,
)
from app.models.booking import Booking, BookingHistory
from app.models.event import Event


def book_tickets(
    db: Session,
    *,
    user_id: uuid.UUID,
    event_id: uuid.UUID,
    tickets: int,
) -> Booking:
    if isinstance(tickets, bool) or not isinstance(tickets, int) or tickets < 1:
        raise BusinessRuleError("Ticket quantity must be a whole number of at least 1")

    try:
        event = db.scalar(
            select(Event).where(Event.id == event_id).with_for_update()
        )
        if event is None:
            raise NotFoundError("Event not found")

        if event.starts_at <= datetime.now(UTC):
            raise BusinessRuleError("Cannot book tickets for a past event")

        if event.available_seats < tickets:
            raise BusinessRuleError("Insufficient seats available")

        unit_price = event.ticket_price
        total_price = (unit_price * tickets).quantize(Decimal("0.01"))
        event.available_seats -= tickets

        booking = Booking(
            user_id=user_id,
            event_id=event.id,
            tickets=tickets,
            unit_price_at_booking=unit_price,
            total_price=total_price,
            status="confirmed",
        )
        db.add(booking)
        db.flush()
        db.add(BookingHistory(booking_id=booking.id, action="created"))
        db.commit()
    except Exception:
        db.rollback()
        raise

    db.refresh(booking)
    _ = booking.event
    return booking


def list_user_bookings(db: Session, *, user_id: uuid.UUID) -> list[Booking]:
    stmt = (
        select(Booking)
        .options(joinedload(Booking.event))
        .where(Booking.user_id == user_id)
        .order_by(Booking.booked_at.desc())
    )
    return list(db.scalars(stmt).all())


def get_user_booking(
    db: Session,
    *,
    user_id: uuid.UUID,
    booking_id: uuid.UUID,
) -> Booking:
    booking = db.scalar(
        select(Booking)
        .options(joinedload(Booking.event))
        .where(Booking.id == booking_id)
    )
    if booking is None:
        raise NotFoundError("Booking not found")
    if booking.user_id != user_id:
        raise AuthorizationError("You do not have access to this booking")
    return booking


def cancel_booking(
    db: Session,
    *,
    user_id: uuid.UUID,
    booking_id: uuid.UUID,
) -> Booking:
    try:
        booking = db.scalar(
            select(Booking).where(Booking.id == booking_id).with_for_update()
        )
        if booking is None:
            raise NotFoundError("Booking not found")

        if booking.user_id != user_id:
            raise AuthorizationError("You cannot cancel another user's booking")

        if booking.status == "cancelled":
            raise ConflictError("Booking is already cancelled")

        event = db.scalar(
            select(Event).where(Event.id == booking.event_id).with_for_update()
        )
        if event is None:
            raise NotFoundError("Event not found")

        if event.starts_at <= datetime.now(UTC):
            raise BusinessRuleError("Cannot cancel booking after event has started")

        booking.status = "cancelled"
        event.available_seats += booking.tickets
        db.add(BookingHistory(booking_id=booking.id, action="cancelled"))
        db.commit()
    except Exception:
        db.rollback()
        raise

    db.refresh(booking)
    _ = booking.event
    return booking
