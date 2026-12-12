import uuid
from datetime import UTC, date, datetime, time
from decimal import Decimal

from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session, selectinload

from app.core.exceptions import BusinessRuleError, ConflictError, NotFoundError
from app.models.booking import Booking
from app.models.event import Event
from app.models.venue import EventSeat, Seat, SeatingSection, Venue
from app.schemas.event import EventCreate, EventUpdate
from app.services.venue_service import compute_seat_view_metrics


def _parse_date_filter(raw: str, *, end_of_day: bool) -> datetime:
    cleaned = raw.strip()
    try:
        if len(cleaned) == 10 and "T" not in cleaned:
            parsed_date = date.fromisoformat(cleaned)
            boundary = time.max if end_of_day else time.min
            return datetime.combine(parsed_date, boundary, tzinfo=UTC)
        parsed_dt = datetime.fromisoformat(cleaned)
        if parsed_dt.tzinfo is None:
            return parsed_dt.replace(tzinfo=UTC)
        return parsed_dt
    except ValueError as exc:
        raise BusinessRuleError(f"Invalid date filter: {raw}") from exc


def list_upcoming_events(
    db: Session,
    *,
    limit: int = 50,
    offset: int = 0,
) -> list[Event]:
    now = datetime.now(UTC)
    stmt = (
        select(Event)
        .where(Event.starts_at >= now)
        .order_by(Event.starts_at.asc())
        .limit(limit)
        .offset(offset)
    )
    return list(db.scalars(stmt).all())


def list_all_events(
    db: Session,
    *,
    limit: int = 100,
    offset: int = 0,
) -> list[Event]:
    stmt = select(Event).order_by(Event.starts_at.asc()).limit(limit).offset(offset)
    return list(db.scalars(stmt).all())


def search_events(
    db: Session,
    *,
    name: str | None = None,
    venue: str | None = None,
    category: str | None = None,
    start_date: str | None = None,
    end_date: str | None = None,
    min_price: Decimal | None = None,
    max_price: Decimal | None = None,
    include_past: bool = False,
    limit: int = 50,
    offset: int = 0,
) -> list[Event]:
    if min_price is not None and max_price is not None and min_price > max_price:
        raise BusinessRuleError("min_price cannot exceed max_price")

    parsed_start = _parse_date_filter(start_date, end_of_day=False) if start_date else None
    parsed_end = _parse_date_filter(end_date, end_of_day=True) if end_date else None
    if parsed_start and parsed_end and parsed_start > parsed_end:
        raise BusinessRuleError("start_date cannot be after end_date")

    stmt = select(Event)
    if not include_past:
        stmt = stmt.where(Event.starts_at >= datetime.now(UTC))
    if name and name.strip():
        stmt = stmt.where(Event.name.ilike(f"%{name.strip()}%"))
    if venue and venue.strip():
        stmt = stmt.where(Event.venue.ilike(f"%{venue.strip()}%"))
    if category and category.strip():
        stmt = stmt.where(func.lower(Event.category) == category.strip().lower())
    if parsed_start is not None:
        stmt = stmt.where(Event.starts_at >= parsed_start)
    if parsed_end is not None:
        stmt = stmt.where(Event.starts_at <= parsed_end)
    if min_price is not None:
        stmt = stmt.where(Event.ticket_price >= min_price)
    if max_price is not None:
        stmt = stmt.where(Event.ticket_price <= max_price)

    stmt = stmt.order_by(Event.starts_at.asc()).limit(limit).offset(offset)
    return list(db.scalars(stmt).all())


def get_event_by_id(db: Session, event_id: uuid.UUID) -> Event:
    event = db.get(Event, event_id)
    if event is None:
        raise NotFoundError("Event not found")
    return event


def _ensure_unique_event_code(
    db: Session,
    event_code: str,
    *,
    exclude_event_id: uuid.UUID | None = None,
) -> None:
    stmt = select(Event.id).where(func.lower(Event.event_code) == event_code.lower())
    if exclude_event_id is not None:
        stmt = stmt.where(Event.id != exclude_event_id)
    if db.scalar(stmt) is not None:
        raise ConflictError("Event code already exists")


def create_event(db: Session, payload: EventCreate) -> Event:
    _ensure_unique_event_code(db, payload.event_code)
    data = payload.model_dump(exclude={"zone_prices"})
    zone_prices = payload.zone_prices or {}

    venue_obj: Venue | None = None
    if payload.venue_id is not None:
        venue_obj = db.scalar(
            select(Venue)
            .options(selectinload(Venue.sections).selectinload(SeatingSection.seats))
            .where(Venue.id == payload.venue_id)
        )
        if venue_obj is None:
            raise NotFoundError("Venue not found")

    event = Event(**data)
    db.add(event)
    try:
        db.flush()
        if venue_obj is not None:
            total_provisioned = 0
            for section in venue_obj.sections:
                override = zone_prices.get(section.zone_type) or zone_prices.get(section.name)
                seat_price = (
                    override.quantize(Decimal("0.01"))
                    if override is not None
                    else (payload.ticket_price * section.price_multiplier).quantize(
                        Decimal("0.01")
                    )
                )
                for seat in section.seats:
                    db.add(
                        EventSeat(
                            event_id=event.id,
                            seat_id=seat.id,
                            price=seat_price,
                            status="available",
                        )
                    )
                    total_provisioned += 1
            event.available_seats = total_provisioned
        db.commit()
    except IntegrityError as exc:
        db.rollback()
        raise ConflictError("Event code already exists") from exc
    db.refresh(event)
    return event


def update_event(db: Session, event_id: uuid.UUID, payload: EventUpdate) -> Event:
    event = get_event_by_id(db, event_id)
    updates = payload.model_dump(exclude_unset=True)

    required_non_null = {"event_code", "name", "venue", "category", "starts_at", "ticket_price", "available_seats"}
    for field_name in required_non_null & updates.keys():
        if updates[field_name] is None:
            raise BusinessRuleError(f"{field_name} cannot be null")

    if "event_code" in updates:
        _ensure_unique_event_code(db, updates["event_code"], exclude_event_id=event_id)

    for key, value in updates.items():
        setattr(event, key, value)

    try:
        db.commit()
    except IntegrityError as exc:
        db.rollback()
        raise ConflictError("Event update conflicts with existing data") from exc
    db.refresh(event)
    return event


def add_event_seats(db: Session, event_id: uuid.UUID, seats: int) -> Event:
    stmt = select(Event).where(Event.id == event_id).with_for_update()
    event = db.scalar(stmt)
    if event is None:
        raise NotFoundError("Event not found")

    has_mapped_seats = (
        db.scalar(select(EventSeat.id).where(EventSeat.event_id == event_id).limit(1))
        is not None
    )
    if has_mapped_seats and event.venue_id is not None:
        target_section = db.scalar(
            select(SeatingSection)
            .where(SeatingSection.venue_id == event.venue_id)
            .order_by(SeatingSection.display_order.desc())
            .limit(1)
        )
        if target_section is not None:
            current_max = (
                db.scalar(
                    select(func.coalesce(func.max(Seat.seat_number), 0)).where(
                        Seat.section_id == target_section.id,
                        Seat.row_label == "ADD",
                    )
                )
                or 0
            )
            for idx in range(1, seats + 1):
                seat_num = current_max + idx
                px = round(((idx - 1) % 12 - 5.5) * 1.15, 2)
                py = 3.4
                pz = round(8.4 + ((idx - 1) // 12) * 1.2, 2)
                stage_dist, view_ang = compute_seat_view_metrics(px, py, pz)
                new_seat = Seat(
                    section_id=target_section.id,
                    row_label="ADD",
                    seat_number=seat_num,
                    label=f"ADD-{seat_num}",
                    pos_x=px,
                    pos_y=py,
                    pos_z=pz,
                    stage_distance=stage_dist,
                    view_angle=view_ang,
                )
                db.add(new_seat)
                db.flush()
                db.add(
                    EventSeat(
                        event_id=event.id,
                        seat_id=new_seat.id,
                        price=event.ticket_price,
                        status="available",
                    )
                )

    event.available_seats += seats
    db.commit()
    db.refresh(event)
    from app.services import waitlist_service

    waitlist_service.process_waitlist_for_event(db, event_id=event.id)
    return event


def delete_event(db: Session, event_id: uuid.UUID) -> None:
    event = get_event_by_id(db, event_id)
    has_booking = db.scalar(
        select(Booking.id).where(Booking.event_id == event_id).limit(1)
    )
    if has_booking is not None:
        raise ConflictError("Cannot delete an event that has existing bookings")

    db.delete(event)
    try:
        db.commit()
    except IntegrityError as exc:
        db.rollback()
        raise ConflictError("Cannot delete an event that has existing bookings") from exc


def update_event_poster(
    db: Session,
    event_id: uuid.UUID,
    poster_url: str,
) -> Event:
    event = get_event_by_id(db, event_id)
    event.poster_url = poster_url
    db.commit()
    db.refresh(event)
    return event
