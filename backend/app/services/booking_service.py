import uuid
from datetime import UTC, datetime
from decimal import Decimal

from sqlalchemy import select, update
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session, joinedload, selectinload

from app.core.exceptions import (
    AuthorizationError,
    BusinessRuleError,
    ConflictError,
    NotFoundError,
)
from app.models.booking import Booking, BookingHistory
from app.models.event import Event
from app.models.seat_lock import SeatLock
from app.models.venue import BookingSeat, EventSeat, Seat


def _load_booking_with_details(db: Session, booking_id: uuid.UUID) -> Booking | None:
    stmt = (
        select(Booking)
        .options(
            joinedload(Booking.event),
            selectinload(Booking.booking_seats)
            .joinedload(BookingSeat.event_seat)
            .joinedload(EventSeat.seat)
            .joinedload(Seat.section),
        )
        .where(Booking.id == booking_id)
    )
    return db.scalar(stmt)


def book_tickets(
    db: Session,
    *,
    user_id: uuid.UUID,
    event_id: uuid.UUID,
    tickets: int | None = None,
    seat_ids: list[uuid.UUID] | None = None,
    lock_id: uuid.UUID | None = None,
) -> Booking:
    if seat_ids is None and tickets is None:
        raise BusinessRuleError("Provide either tickets or seat_ids")
    if seat_ids is not None and len(seat_ids) == 0:
        raise BusinessRuleError("Select at least one seat")
    if tickets is not None and (
        isinstance(tickets, bool) or not isinstance(tickets, int) or tickets < 1
    ):
        raise BusinessRuleError("Ticket quantity must be a whole number of at least 1")

    try:
        from app.services.seat_lock_service import expire_stale_seat_locks

        event = db.scalar(
            select(Event).where(Event.id == event_id).with_for_update()
        )
        if event is None:
            raise NotFoundError("Event not found")

        if event.starts_at <= datetime.now(UTC):
            raise BusinessRuleError("Cannot book tickets for a past event")

        expire_stale_seat_locks(db, event_id=event_id, commit=False)

        locked_seats: list[EventSeat] = []
        now = datetime.now(UTC)
        if seat_ids is not None:
            unique_ids = sorted(set(seat_ids), key=str)
            locked_seats = list(
                db.scalars(
                    select(EventSeat)
                    .where(
                        EventSeat.event_id == event_id,
                        EventSeat.id.in_(unique_ids),
                    )
                    .order_by(EventSeat.id)
                    .with_for_update()
                ).all()
            )
            if len(locked_seats) != len(unique_ids):
                raise NotFoundError("One or more selected seats do not belong to this event")

            unavailable_seat_ids = [
                es.seat_id for es in locked_seats if es.status != "available"
            ]
            if unavailable_seat_ids:
                labels = list(
                    db.scalars(
                        select(Seat.label).where(Seat.id.in_(unavailable_seat_ids))
                    ).all()
                )
                raise ConflictError(
                    f"Selected seats are no longer available: {', '.join(labels)}"
                )

            active_seat_locks = list(
                db.scalars(
                    select(SeatLock)
                    .where(
                        SeatLock.seat_id.in_(unique_ids),
                        SeatLock.status == "active",
                        SeatLock.expires_at > now,
                    )
                    .with_for_update()
                ).all()
            )
            if any(lock.user_id != user_id for lock in active_seat_locks):
                raise ConflictError(
                    "One or more selected seats are temporarily locked by another user"
                )

            if lock_id is not None:
                group_locks = list(
                    db.scalars(
                        select(SeatLock)
                        .where(SeatLock.lock_group_id == lock_id)
                        .with_for_update()
                    ).all()
                )
                valid_ids = {
                    lock.seat_id
                    for lock in group_locks
                    if lock.user_id == user_id
                    and lock.event_id == event_id
                    and lock.status == "active"
                    and lock.expires_at > now
                }
                if not set(unique_ids).issubset(valid_ids):
                    raise ConflictError(
                        "Your temporary seat reservation has expired or is invalid. Please select your seats again."
                    )
            else:
                active_by_me = {
                    lock.seat_id for lock in active_seat_locks if lock.user_id == user_id
                }
                missing_active = [sid for sid in unique_ids if sid not in active_by_me]
                if missing_active:
                    recent_locks = list(
                        db.scalars(
                            select(SeatLock)
                            .where(
                                SeatLock.event_id == event_id,
                                SeatLock.user_id == user_id,
                                SeatLock.seat_id.in_(missing_active),
                                SeatLock.status.in_(["active", "expired"]),
                            )
                            .order_by(SeatLock.created_at.desc())
                        ).all()
                    )
                    if any(r.status == "expired" for r in recent_locks):
                        raise ConflictError(
                            "Your temporary seat lock has expired. Please select your seats again."
                        )

            ticket_count = len(locked_seats)
            if event.available_seats < ticket_count:
                raise ConflictError("Insufficient seats available")

            total_price = sum(
                (es.price for es in locked_seats), Decimal("0.00")
            ).quantize(Decimal("0.01"))
            unit_price = (total_price / ticket_count).quantize(Decimal("0.01"))
        else:
            assert tickets is not None
            ticket_count = tickets
            has_seat_map = (
                db.scalar(
                    select(EventSeat.id).where(EventSeat.event_id == event_id).limit(1)
                )
                is not None
            )
            if has_seat_map:
                held_seat_ids = list(
                    db.scalars(
                        select(SeatLock.seat_id).where(
                            SeatLock.event_id == event_id,
                            SeatLock.status == "active",
                            SeatLock.expires_at > now,
                        )
                    ).all()
                )
                stmt = select(EventSeat).where(
                    EventSeat.event_id == event_id,
                    EventSeat.status == "available",
                )
                if held_seat_ids:
                    stmt = stmt.where(EventSeat.id.not_in(held_seat_ids))
                locked_seats = list(
                    db.scalars(
                        stmt.order_by(EventSeat.id).limit(ticket_count).with_for_update()
                    ).all()
                )
                if len(locked_seats) < ticket_count or event.available_seats < ticket_count:
                    raise BusinessRuleError("Insufficient seats available")
                total_price = sum(
                    (es.price for es in locked_seats), Decimal("0.00")
                ).quantize(Decimal("0.01"))
                unit_price = (total_price / ticket_count).quantize(Decimal("0.01"))
            else:
                if event.available_seats < ticket_count:
                    raise BusinessRuleError("Insufficient seats available")
                unit_price = event.ticket_price
                total_price = (unit_price * ticket_count).quantize(Decimal("0.01"))

        event.available_seats -= ticket_count
        booking = Booking(
            user_id=user_id,
            event_id=event.id,
            tickets=ticket_count,
            unit_price_at_booking=unit_price,
            total_price=total_price,
            status="confirmed",
        )
        db.add(booking)
        db.flush()

        for es in locked_seats:
            es.status = "booked"
            db.add(
                BookingSeat(
                    booking_id=booking.id,
                    event_seat_id=es.id,
                    seat_price_at_booking=es.price,
                    is_active=True,
                )
            )

        if locked_seats:
            booked_es_ids = [es.id for es in locked_seats]
            db.execute(
                update(SeatLock)
                .where(
                    SeatLock.event_id == event_id,
                    SeatLock.user_id == user_id,
                    SeatLock.seat_id.in_(booked_es_ids),
                    SeatLock.status == "active",
                )
                .values(status="converted")
            )
            db.execute(
                update(SeatLock)
                .where(
                    SeatLock.event_id == event_id,
                    SeatLock.user_id == user_id,
                    SeatLock.status == "active",
                )
                .values(status="released")
            )

        from app.services import waitlist_service

        waitlist_service.mark_user_waitlist_fulfilled(
            db, user_id=user_id, event_id=event.id
        )
        db.add(BookingHistory(booking_id=booking.id, action="created"))
        db.commit()
    except IntegrityError as exc:
        db.rollback()
        raise ConflictError(
            "One or more selected seats were just reserved by another user"
        ) from exc
    except Exception:
        db.rollback()
        raise

    loaded = _load_booking_with_details(db, booking.id)
    return loaded if loaded is not None else booking


def list_user_bookings(db: Session, *, user_id: uuid.UUID) -> list[Booking]:
    stmt = (
        select(Booking)
        .options(
            joinedload(Booking.event),
            selectinload(Booking.booking_seats)
            .joinedload(BookingSeat.event_seat)
            .joinedload(EventSeat.seat)
            .joinedload(Seat.section),
        )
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
    booking = _load_booking_with_details(db, booking_id)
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

        active_booking_seats = list(
            db.scalars(
                select(BookingSeat)
                .where(
                    BookingSeat.booking_id == booking.id,
                    BookingSeat.is_active.is_(True),
                )
                .order_by(BookingSeat.event_seat_id)
                .with_for_update()
            ).all()
        )
        if active_booking_seats:
            seat_ids_to_free = [bs.event_seat_id for bs in active_booking_seats]
            locked_event_seats = {
                es.id: es
                for es in db.scalars(
                    select(EventSeat)
                    .where(EventSeat.id.in_(seat_ids_to_free))
                    .order_by(EventSeat.id)
                    .with_for_update()
                ).all()
            }
            for bs in active_booking_seats:
                bs.is_active = False
                if bs.event_seat_id in locked_event_seats:
                    locked_event_seats[bs.event_seat_id].status = "available"

        booking.status = "cancelled"
        event.available_seats += booking.tickets
        db.add(BookingHistory(booking_id=booking.id, action="cancelled"))
        db.commit()
    except Exception:
        db.rollback()
        raise

    from app.services import waitlist_service

    waitlist_service.process_waitlist_for_event(db, event_id=event.id)

    loaded = _load_booking_with_details(db, booking.id)
    return loaded if loaded is not None else booking
