from datetime import UTC, datetime, timedelta
import uuid

from sqlalchemy import func, select, update
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session, joinedload

from app.core.config import get_settings
from app.core.exceptions import (
    AuthorizationError,
    BusinessRuleError,
    ConflictError,
    NotFoundError,
)
from app.models.event import Event
from app.models.seat_lock import SeatLock
from app.models.venue import EventSeat, SeatingSection
from app.models.waitlist import Notification, WaitlistEntry
from app.schemas.waitlist import (
    NotificationResponse,
    WaitlistCancelResponse,
    WaitlistEntryResponse,
    WaitlistProcessResponse,
)
from app.services import seat_lock_service


def _status_message(entry: WaitlistEntry) -> str:
    event_name = entry.event.name if entry.event else "this event"
    if entry.status == "waiting":
        return f"You have joined the waitlist for {event_name}."
    if entry.status == "notified":
        return (
            f"Seats are available for {event_name}! Confirm your booking before "
            "your priority window expires."
        )
    if entry.status == "fulfilled":
        return f"Your waitlist reservation for {event_name} has been booked."
    if entry.status == "cancelled":
        return f"Waitlist entry for {event_name} was cancelled."
    if entry.status == "expired":
        return f"Your 15-minute waitlist notification for {event_name} expired."
    return f"Waitlist status for {event_name}: {entry.status}"


def _to_waitlist_response(entry: WaitlistEntry) -> WaitlistEntryResponse:
    preferred_name = (
        entry.preferred_section.zone_type
        if entry.preferred_section is not None
        else "Any"
    )
    return WaitlistEntryResponse(
        id=entry.id,
        event_id=entry.event_id,
        event_name=entry.event.name,
        event_starts_at=entry.event.starts_at,
        venue=entry.event.venue,
        user_id=entry.user_id,
        user_email=entry.user.email,
        preferred_section_id=entry.preferred_section_id,
        preferred_section=preferred_name,
        ticket_quantity=entry.ticket_quantity,
        status=entry.status,
        message=_status_message(entry),
        created_at=entry.created_at,
        updated_at=entry.updated_at,
        notified_at=entry.notified_at,
        expires_at=entry.expires_at,
    )


def _load_waitlist_entry(db: Session, entry_id: uuid.UUID) -> WaitlistEntry | None:
    return db.scalar(
        select(WaitlistEntry)
        .options(
            joinedload(WaitlistEntry.event),
            joinedload(WaitlistEntry.user),
            joinedload(WaitlistEntry.preferred_section),
        )
        .where(WaitlistEntry.id == entry_id)
    )


def _resolve_preferred_section(
    db: Session,
    *,
    event: Event,
    preferred_section: str,
    preferred_section_id: uuid.UUID | None,
) -> uuid.UUID | None:
    if preferred_section_id is not None:
        sec = db.scalar(
            select(SeatingSection).where(
                SeatingSection.id == preferred_section_id,
                SeatingSection.venue_id == event.venue_id,
            )
        )
        if sec is None:
            raise NotFoundError("Selected seating section not found for this event")
        return sec.id

    normalized = preferred_section.strip().lower()
    if normalized in ("", "any", "any available section", "any section"):
        return None

    if event.venue_id is None:
        raise NotFoundError(f"Seating section '{preferred_section}' not found")

    sec = db.scalar(
        select(SeatingSection).where(
            SeatingSection.venue_id == event.venue_id,
            (func.lower(SeatingSection.zone_type) == normalized)
            | (func.lower(SeatingSection.name) == normalized),
        )
    )
    if sec is None:
        raise NotFoundError(
            f"Seating section '{preferred_section}' not found for this event"
        )
    return sec.id


def join_waitlist(
    db: Session,
    *,
    user_id: uuid.UUID,
    event_id: uuid.UUID,
    preferred_section: str = "Any",
    preferred_section_id: uuid.UUID | None = None,
    ticket_quantity: int = 1,
) -> WaitlistEntryResponse:
    if ticket_quantity < 1 or ticket_quantity > 4:
        raise BusinessRuleError("Ticket quantity must be between 1 and 4")

    event = db.scalar(select(Event).where(Event.id == event_id))
    if event is None:
        raise NotFoundError("Event not found")
    if event.starts_at <= datetime.now(UTC):
        raise BusinessRuleError("Cannot join waitlist for an event that has already started")

    section_id = _resolve_preferred_section(
        db,
        event=event,
        preferred_section=preferred_section,
        preferred_section_id=preferred_section_id,
    )

    dup_stmt = select(WaitlistEntry).where(
        WaitlistEntry.user_id == user_id,
        WaitlistEntry.event_id == event_id,
        WaitlistEntry.status.in_(["waiting", "notified"]),
    )
    if section_id is None:
        dup_stmt = dup_stmt.where(WaitlistEntry.preferred_section_id.is_(None))
    else:
        dup_stmt = dup_stmt.where(WaitlistEntry.preferred_section_id == section_id)

    if db.scalar(dup_stmt) is not None:
        raise ConflictError(
            "You already have an active waitlist entry for this event and seating preference"
        )

    entry = WaitlistEntry(
        event_id=event_id,
        user_id=user_id,
        preferred_section_id=section_id,
        ticket_quantity=ticket_quantity,
        status="waiting",
    )
    db.add(entry)
    try:
        db.commit()
    except IntegrityError as exc:
        db.rollback()
        raise ConflictError(
            "You already have an active waitlist entry for this event and seating preference"
        ) from exc

    loaded = _load_waitlist_entry(db, entry.id)
    assert loaded is not None
    return _to_waitlist_response(loaded)


def list_my_waitlist(db: Session, *, user_id: uuid.UUID) -> list[WaitlistEntryResponse]:
    rows = list(
        db.scalars(
            select(WaitlistEntry)
            .options(
                joinedload(WaitlistEntry.event),
                joinedload(WaitlistEntry.user),
                joinedload(WaitlistEntry.preferred_section),
            )
            .where(WaitlistEntry.user_id == user_id)
            .order_by(WaitlistEntry.created_at.desc())
        ).all()
    )
    return [_to_waitlist_response(r) for r in rows]


def get_waitlist_entry(
    db: Session, *, user_id: uuid.UUID, entry_id: uuid.UUID
) -> WaitlistEntryResponse:
    entry = _load_waitlist_entry(db, entry_id)
    if entry is None:
        raise NotFoundError("Waitlist entry not found")
    if entry.user_id != user_id:
        raise AuthorizationError("You do not have access to this waitlist entry")
    return _to_waitlist_response(entry)


def cancel_waitlist_entry(
    db: Session, *, user_id: uuid.UUID, entry_id: uuid.UUID
) -> WaitlistCancelResponse:
    entry = db.scalar(
        select(WaitlistEntry).where(WaitlistEntry.id == entry_id).with_for_update()
    )
    if entry is None:
        raise NotFoundError("Waitlist entry not found")
    if entry.user_id != user_id:
        raise AuthorizationError("You cannot cancel another user's waitlist entry")

    was_notified = entry.status == "notified"
    if entry.status in ("waiting", "notified"):
        entry.status = "cancelled"
        db.commit()
    else:
        db.rollback()
        raise ConflictError(f"Waitlist entry is already {entry.status}")

    if was_notified:
        process_waitlist_for_event(db, event_id=entry.event_id)

    return WaitlistCancelResponse(id=entry.id, status="cancelled")


def expire_stale_waitlist_notifications(
    db: Session,
    *,
    event_id: uuid.UUID | None = None,
    commit: bool = True,
) -> tuple[int, list[uuid.UUID]]:
    """Mark timed-out waitlist notifications as expired and return affected event IDs."""
    now = datetime.now(UTC)
    stmt = (
        update(WaitlistEntry)
        .where(WaitlistEntry.status == "notified", WaitlistEntry.expires_at <= now)
        .values(status="expired", updated_at=now)
        .returning(WaitlistEntry.event_id)
    )
    if event_id is not None:
        stmt = stmt.where(WaitlistEntry.event_id == event_id)

    expired_events = list(db.scalars(stmt).all())
    if expired_events and commit:
        db.commit()
    elif expired_events:
        db.flush()
    return len(expired_events), list(set(expired_events))


def process_waitlist_for_event(
    db: Session, *, event_id: uuid.UUID
) -> WaitlistProcessResponse:
    """Process waiting entries in strict FIFO order without overselling or auto-booking."""
    window_minutes = get_settings().waitlist_notification_minutes
    now = datetime.now(UTC)

    try:
        event = db.scalar(
            select(Event).where(Event.id == event_id).with_for_update()
        )
        if event is None:
            raise NotFoundError("Event not found")

        seat_lock_service.expire_stale_seat_locks(db, event_id=event_id, commit=False)
        expired_count, _ = expire_stale_waitlist_notifications(
            db, event_id=event_id, commit=False
        )

        # Compute real unlocked availability per section & overall
        event_seat_count = db.scalar(
            select(func.count(EventSeat.id)).where(EventSeat.event_id == event_id)
        )
        has_seat_map = bool(event_seat_count and event_seat_count > 0)

        section_avail: dict[uuid.UUID, int] = {}
        total_avail = 0

        if has_seat_map:
            active_held_ids = set(
                db.scalars(
                    select(SeatLock.seat_id).where(
                        SeatLock.event_id == event_id,
                        SeatLock.status == "active",
                        SeatLock.expires_at > now,
                    )
                ).all()
            )
            from app.models.venue import Seat

            seat_sec_rows = list(
                db.execute(
                    select(EventSeat.id, Seat.section_id)
                    .join(Seat, EventSeat.seat_id == Seat.id)
                    .where(
                        EventSeat.event_id == event_id,
                        EventSeat.status == "available",
                    )
                ).all()
            )
            for es_id, sec_id in seat_sec_rows:
                if es_id not in active_held_ids:
                    total_avail += 1
                    section_avail[sec_id] = section_avail.get(sec_id, 0) + 1
        else:
            total_avail = max(event.available_seats, 0)

        # Subtract currently active notified allocations so we never oversell
        active_notified = list(
            db.scalars(
                select(WaitlistEntry).where(
                    WaitlistEntry.event_id == event_id,
                    WaitlistEntry.status == "notified",
                    WaitlistEntry.expires_at > now,
                )
            ).all()
        )
        for held_entry in active_notified:
            total_avail = max(0, total_avail - held_entry.ticket_quantity)
            if held_entry.preferred_section_id is not None:
                sec_id = held_entry.preferred_section_id
                section_avail[sec_id] = max(
                    0, section_avail.get(sec_id, 0) - held_entry.ticket_quantity
                )

        sec_labels = {}
        if event.venue_id is not None:
            sec_labels = {
                s.id: s.zone_type
                for s in db.scalars(
                    select(SeatingSection).where(
                        SeatingSection.venue_id == event.venue_id
                    )
                ).all()
            }

        waiting_entries = list(
            db.scalars(
                select(WaitlistEntry)
                .where(
                    WaitlistEntry.event_id == event_id,
                    WaitlistEntry.status == "waiting",
                )
                .order_by(WaitlistEntry.created_at.asc(), WaitlistEntry.id.asc())
                .with_for_update()
            ).all()
        )

        notified_count = 0
        expires_at = now + timedelta(minutes=window_minutes)

        for entry in waiting_entries:
            if total_avail <= 0:
                break
            qty = entry.ticket_quantity
            if total_avail < qty:
                continue

            if entry.preferred_section_id is not None:
                sec_id = entry.preferred_section_id
                if has_seat_map and section_avail.get(sec_id, 0) < qty:
                    continue
                if has_seat_map:
                    section_avail[sec_id] = max(0, section_avail.get(sec_id, 0) - qty)
                sec_label = sec_labels.get(sec_id, "your requested")
            else:
                sec_label = "any available"

            total_avail = max(0, total_avail - qty)
            entry.status = "notified"
            entry.notified_at = now
            entry.expires_at = expires_at
            entry.updated_at = now

            db.add(
                Notification(
                    user_id=entry.user_id,
                    event_id=event.id,
                    waitlist_entry_id=entry.id,
                    type="waitlist_available",
                    title=f"Tickets Available — {event.name}",
                    message=(
                        f"{qty} ticket{'s' if qty > 1 else ''} in {sec_label} "
                        f"for {event.name} opened up. Book within {window_minutes} minutes "
                        "to confirm your seats."
                    ),
                    is_read=False,
                )
            )
            notified_count += 1

        db.commit()
    except Exception:
        db.rollback()
        raise

    return WaitlistProcessResponse(
        event_id=event_id,
        expired_notifications=expired_count,
        notified_entries=notified_count,
    )


def mark_user_waitlist_fulfilled(
    db: Session, *, user_id: uuid.UUID, event_id: uuid.UUID
) -> None:
    """Mark an active notified waitlist entry fulfilled once the user completes checkout."""
    now = datetime.now(UTC)
    db.execute(
        update(WaitlistEntry)
        .where(
            WaitlistEntry.user_id == user_id,
            WaitlistEntry.event_id == event_id,
            WaitlistEntry.status == "notified",
        )
        .values(status="fulfilled", updated_at=now)
    )


def list_user_notifications(
    db: Session, *, user_id: uuid.UUID
) -> list[NotificationResponse]:
    rows = list(
        db.scalars(
            select(Notification)
            .options(joinedload(Notification.event))
            .where(Notification.user_id == user_id)
            .order_by(Notification.created_at.desc())
        ).all()
    )
    return [
        NotificationResponse(
            id=n.id,
            user_id=n.user_id,
            event_id=n.event_id,
            event_name=n.event.name if n.event else None,
            waitlist_entry_id=n.waitlist_entry_id,
            type=n.type,
            title=n.title,
            message=n.message,
            is_read=n.is_read,
            created_at=n.created_at,
        )
        for n in rows
    ]


def mark_notification_read(
    db: Session, *, user_id: uuid.UUID, notification_id: uuid.UUID
) -> NotificationResponse:
    notif = db.scalar(
        select(Notification)
        .options(joinedload(Notification.event))
        .where(Notification.id == notification_id)
    )
    if notif is None:
        raise NotFoundError("Notification not found")
    if notif.user_id != user_id:
        raise AuthorizationError("You cannot modify another user's notification")
    notif.is_read = True
    db.commit()
    db.refresh(notif)
    return NotificationResponse(
        id=notif.id,
        user_id=notif.user_id,
        event_id=notif.event_id,
        event_name=notif.event.name if notif.event else None,
        waitlist_entry_id=notif.waitlist_entry_id,
        type=notif.type,
        title=notif.title,
        message=notif.message,
        is_read=notif.is_read,
        created_at=notif.created_at,
    )


def run_expiry_cleanup_cycle(db: Session) -> None:
    """Scheduled worker step: expire stale locks & notifications, then notify FIFO waiters."""
    expired_lock_events = seat_lock_service.expire_stale_seat_locks(db, commit=True)
    _, expired_notif_events = expire_stale_waitlist_notifications(db, commit=True)
    affected_events = set(expired_lock_events) | set(expired_notif_events)
    for eid in affected_events:
        process_waitlist_for_event(db, event_id=eid)
