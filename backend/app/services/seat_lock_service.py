from datetime import UTC, datetime, timedelta
import uuid

from sqlalchemy import select, update
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.exceptions import (
    AuthorizationError,
    BusinessRuleError,
    ConflictError,
    NotFoundError,
)
from app.models.event import Event
from app.models.seat_lock import SeatLock
from app.models.venue import EventSeat, Seat
from app.schemas.seat_lock import SeatLockReleaseResponse, SeatLockResponse


def expire_stale_seat_locks(
    db: Session,
    *,
    event_id: uuid.UUID | None = None,
    commit: bool = True,
) -> list[uuid.UUID]:
    """Transition any overdue active seat locks to expired and return affected event IDs."""
    now = datetime.now(UTC)
    stmt = (
        update(SeatLock)
        .where(SeatLock.status == "active", SeatLock.expires_at <= now)
        .values(status="expired")
        .returning(SeatLock.event_id)
    )
    if event_id is not None:
        stmt = stmt.where(SeatLock.event_id == event_id)

    expired_events = list(db.scalars(stmt).all())
    if expired_events and commit:
        db.commit()
    elif expired_events:
        db.flush()
    return list(set(expired_events))


def acquire_seat_lock(
    db: Session,
    *,
    user_id: uuid.UUID,
    event_id: uuid.UUID,
    seat_ids: list[uuid.UUID],
    lock_seconds: int | None = None,
) -> SeatLockResponse:
    if not seat_ids:
        raise BusinessRuleError("Select at least one seat to lock")
    unique_ids = sorted(set(seat_ids), key=str)

    ttl_seconds = (
        lock_seconds
        if lock_seconds is not None
        else get_settings().seat_lock_seconds
    )

    try:
        event = db.scalar(
            select(Event).where(Event.id == event_id).with_for_update()
        )
        if event is None:
            raise NotFoundError("Event not found")
        if event.starts_at <= datetime.now(UTC):
            raise BusinessRuleError("Cannot lock seats for a past event")

        # Expire stale active locks atomically inside the lock transaction
        expire_stale_seat_locks(db, event_id=event_id, commit=False)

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

        unavailable_booked = [
            es.seat_id for es in locked_seats if es.status != "available"
        ]
        if unavailable_booked:
            labels = list(
                db.scalars(
                    select(Seat.label).where(Seat.id.in_(unavailable_booked))
                ).all()
            )
            raise ConflictError(
                f"One or more selected seats are already booked: {', '.join(labels)}"
            )

        now = datetime.now(UTC)
        existing_active = list(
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
        held_by_other = [
            lock.seat_id for lock in existing_active if lock.user_id != user_id
        ]
        if held_by_other:
            raise ConflictError(
                "One or more selected seats are temporarily held by another user"
            )

        # Replace this user's active locks for this event with the updated selection
        db.execute(
            update(SeatLock)
            .where(
                SeatLock.event_id == event_id,
                SeatLock.user_id == user_id,
                SeatLock.status == "active",
            )
            .values(status="released")
        )
        db.flush()

        lock_group_id = uuid.uuid4()
        expires_at = now + timedelta(seconds=ttl_seconds)

        for es_id in unique_ids:
            db.add(
                SeatLock(
                    lock_group_id=lock_group_id,
                    event_id=event_id,
                    seat_id=es_id,
                    user_id=user_id,
                    expires_at=expires_at,
                    status="active",
                )
            )
        db.commit()
    except IntegrityError as exc:
        db.rollback()
        raise ConflictError(
            "One or more selected seats were just locked by another user"
        ) from exc
    except Exception:
        db.rollback()
        raise

    remaining = max(0, int((expires_at - datetime.now(UTC)).total_seconds()))
    return SeatLockResponse(
        lock_id=lock_group_id,
        event_id=event_id,
        seat_ids=unique_ids,
        expires_at=expires_at,
        remaining_seconds=remaining,
        status="active",
    )


def list_user_active_locks(
    db: Session, *, user_id: uuid.UUID
) -> list[SeatLockResponse]:
    expire_stale_seat_locks(db, commit=True)
    now = datetime.now(UTC)
    rows = list(
        db.scalars(
            select(SeatLock)
            .where(
                SeatLock.user_id == user_id,
                SeatLock.status == "active",
                SeatLock.expires_at > now,
            )
            .order_by(SeatLock.expires_at.asc(), SeatLock.created_at.asc())
        ).all()
    )

    grouped: dict[uuid.UUID, dict] = {}
    for row in rows:
        bucket = grouped.setdefault(
            row.lock_group_id,
            {
                "lock_id": row.lock_group_id,
                "event_id": row.event_id,
                "seat_ids": [],
                "expires_at": row.expires_at,
            },
        )
        bucket["seat_ids"].append(row.seat_id)

    return [
        SeatLockResponse(
            lock_id=b["lock_id"],
            event_id=b["event_id"],
            seat_ids=b["seat_ids"],
            expires_at=b["expires_at"],
            remaining_seconds=max(
                0, int((b["expires_at"] - datetime.now(UTC)).total_seconds())
            ),
            status="active",
        )
        for b in grouped.values()
    ]


def release_seat_lock(
    db: Session,
    *,
    user_id: uuid.UUID,
    lock_id: uuid.UUID,
) -> tuple[uuid.UUID, SeatLockReleaseResponse]:
    rows = list(
        db.scalars(
            select(SeatLock)
            .where((SeatLock.lock_group_id == lock_id) | (SeatLock.id == lock_id))
            .with_for_update()
        ).all()
    )
    if not rows:
        raise NotFoundError("Seat lock not found")

    if any(r.user_id != user_id for r in rows):
        raise AuthorizationError("You cannot release another user's seat lock")

    event_id = rows[0].event_id
    released_ids: list[uuid.UUID] = []
    for row in rows:
        if row.status == "active":
            row.status = "released"
            released_ids.append(row.seat_id)

    db.commit()
    return event_id, SeatLockReleaseResponse(
        lock_id=lock_id,
        released_seat_ids=released_ids,
        status="released",
    )
