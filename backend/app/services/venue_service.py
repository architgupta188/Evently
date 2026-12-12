import math
import uuid
from datetime import UTC, datetime
from decimal import Decimal

from sqlalchemy import or_, select
from sqlalchemy.orm import Session, joinedload, selectinload

from app.core.exceptions import NotFoundError
from app.models.event import Event
from app.models.seat_lock import SeatLock
from app.models.venue import EventSeat, Seat, SeatingSection, Venue
from app.schemas.venue import (
    EventSeatItem,
    EventSeatsResponse,
    EventSectionAvailability,
    SeatPreviewResponse,
    SeatingSectionSummary,
    VenueResponse,
)

STAGE_CENTER_Z = -5.8


def compute_seat_view_metrics(
    pos_x: float,
    pos_y: float,
    pos_z: float,
) -> tuple[float, float]:
    """Compute approximate stage distance (m) and view angle (deg) from coordinates."""
    dz = max(0.5, pos_z - STAGE_CENTER_Z)
    distance = round(math.sqrt(pos_x**2 + pos_y**2 + dz**2) * 2.1, 1)
    angle = round(math.degrees(math.atan2(pos_x, dz)), 1)
    return distance, angle

DEFAULT_VENUE_TEMPLATES = [
    {
        "name": "Grand Concert Arena",
        "city": "Jaipur",
        "stage_label": "MAIN STAGE",
        "layout_type": "arena",
        "sections": [
            {
                "name": "VIP",
                "zone_type": "VIP",
                "prefix": "VIP",
                "multiplier": Decimal("2.00"),
                "color_hex": "#F97316",
                "rows": [("A", 8, -2.4, 0.2), ("B", 8, -1.2, 0.35)],
            },
            {
                "name": "Premium",
                "zone_type": "Premium",
                "prefix": "PREM",
                "multiplier": Decimal("1.50"),
                "color_hex": "#0EA5E9",
                "rows": [
                    ("C", 10, 0.5, 0.8),
                    ("D", 10, 1.7, 1.15),
                    ("E", 10, 2.9, 1.5),
                ],
            },
            {
                "name": "General",
                "zone_type": "General",
                "prefix": "GEN",
                "multiplier": Decimal("1.00"),
                "color_hex": "#10B981",
                "rows": [
                    ("F", 12, 4.6, 2.1),
                    ("G", 12, 5.8, 2.5),
                    ("H", 12, 7.0, 2.9),
                ],
            },
        ],
    },
    {
        "name": "Intimate Comedy Club",
        "city": "Mumbai",
        "stage_label": "COMEDY STAGE",
        "layout_type": "comedy_club",
        "sections": [
            {
                "name": "VIP",
                "zone_type": "VIP",
                "prefix": "VIP",
                "multiplier": Decimal("1.80"),
                "color_hex": "#F97316",
                "rows": [("A", 6, -2.2, 0.2), ("B", 6, -1.0, 0.35)],
            },
            {
                "name": "Premium",
                "zone_type": "Premium",
                "prefix": "PREM",
                "multiplier": Decimal("1.35"),
                "color_hex": "#0EA5E9",
                "rows": [("C", 8, 0.6, 0.8), ("D", 8, 1.8, 1.15)],
            },
            {
                "name": "General",
                "zone_type": "General",
                "prefix": "GEN",
                "multiplier": Decimal("1.00"),
                "color_hex": "#10B981",
                "rows": [("E", 10, 3.4, 1.75), ("F", 10, 4.6, 2.15)],
            },
        ],
    },
]


def _build_venue_from_template(db: Session, template: dict) -> Venue:
    venue = Venue(
        name=template["name"],
        city=template["city"],
        stage_label=template["stage_label"],
        layout_type=template["layout_type"],
    )
    db.add(venue)
    db.flush()

    for order, sec_cfg in enumerate(template["sections"], start=1):
        section = SeatingSection(
            venue_id=venue.id,
            name=sec_cfg["name"],
            zone_type=sec_cfg["zone_type"],
            price_multiplier=sec_cfg["multiplier"],
            color_hex=sec_cfg["color_hex"],
            display_order=order,
        )
        db.add(section)
        db.flush()

        for row_label, cols, base_z, tier_y in sec_cfg["rows"]:
            half = cols / 2
            for idx in range(cols):
                seat_num = idx + 1
                aisle_shift = -0.45 if idx < half else 0.45
                pos_x = round((idx - (cols - 1) / 2) * 1.15 + aisle_shift, 2)
                curve_z = round(base_z + 0.025 * (pos_x**2), 2)
                stage_dist, view_ang = compute_seat_view_metrics(pos_x, tier_y, curve_z)
                seat = Seat(
                    section_id=section.id,
                    row_label=row_label,
                    seat_number=seat_num,
                    label=f"{sec_cfg['prefix']}-{row_label}{seat_num}",
                    pos_x=pos_x,
                    pos_y=tier_y,
                    pos_z=curve_z,
                    stage_distance=stage_dist,
                    view_angle=view_ang,
                )
                db.add(seat)

    return venue


def ensure_default_venues(db: Session) -> list[Venue]:
    existing = list(
        db.scalars(
            select(Venue)
            .options(selectinload(Venue.sections).selectinload(SeatingSection.seats))
            .order_by(Venue.created_at.asc())
        ).all()
    )
    existing_names = {v.name for v in existing}
    created = False
    for template in DEFAULT_VENUE_TEMPLATES:
        if template["name"] not in existing_names:
            _build_venue_from_template(db, template)
            created = True

    if created:
        db.commit()
        existing = list(
            db.scalars(
                select(Venue)
                .options(selectinload(Venue.sections).selectinload(SeatingSection.seats))
                .order_by(Venue.created_at.asc())
            ).all()
        )
    return existing


def list_venues(db: Session) -> list[VenueResponse]:
    venues = ensure_default_venues(db)
    results: list[VenueResponse] = []
    for venue in venues:
        sections = [
            SeatingSectionSummary(
                id=sec.id,
                name=sec.name,
                zone_type=sec.zone_type,
                price_multiplier=sec.price_multiplier,
                color_hex=sec.color_hex,
                seat_count=len(sec.seats),
            )
            for sec in venue.sections
        ]
        results.append(
            VenueResponse(
                id=venue.id,
                name=venue.name,
                city=venue.city,
                stage_label=venue.stage_label,
                layout_type=venue.layout_type,
                total_seats=sum(s.seat_count for s in sections),
                sections=sections,
            )
        )
    return results


def get_event_seats(
    db: Session,
    event_id: uuid.UUID,
    *,
    current_user_id: uuid.UUID | None = None,
) -> EventSeatsResponse:
    from app.services.seat_lock_service import expire_stale_seat_locks

    event = db.scalar(
        select(Event)
        .options(joinedload(Event.venue_ref))
        .where(Event.id == event_id)
    )
    if event is None:
        raise NotFoundError("Event not found")

    expire_stale_seat_locks(db, event_id=event_id, commit=True)

    now = datetime.now(UTC)
    active_locks = {
        lock.seat_id: lock
        for lock in db.scalars(
            select(SeatLock).where(
                SeatLock.event_id == event_id,
                SeatLock.status == "active",
                SeatLock.expires_at > now,
            )
        ).all()
    }

    event_seats = list(
        db.scalars(
            select(EventSeat)
            .options(joinedload(EventSeat.seat).joinedload(Seat.section))
            .where(EventSeat.event_id == event_id)
        ).all()
    )

    event_seats.sort(
        key=lambda es: (
            es.seat.section.display_order,
            es.seat.row_label,
            es.seat.seat_number,
        )
    )

    section_buckets: dict[uuid.UUID, dict] = {}
    seat_items: list[EventSeatItem] = []

    for es in event_seats:
        sec = es.seat.section
        lock = active_locks.get(es.id)
        if es.status == "booked":
            effective_status = "booked"
        elif lock is not None:
            effective_status = "locked"
        else:
            effective_status = "available"

        locked_by_me = bool(
            lock is not None
            and current_user_id is not None
            and lock.user_id == current_user_id
        )

        if sec.id not in section_buckets:
            section_buckets[sec.id] = {
                "id": sec.id,
                "name": sec.name,
                "zone_type": sec.zone_type,
                "color_hex": sec.color_hex,
                "display_order": sec.display_order,
                "available_count": 0,
                "total_count": 0,
                "prices": [],
            }
        bucket = section_buckets[sec.id]
        bucket["total_count"] += 1
        if effective_status == "available":
            bucket["available_count"] += 1
        bucket["prices"].append(es.price)

        seat_items.append(
            EventSeatItem(
                id=es.id,
                seat_id=es.seat_id,
                section_id=sec.id,
                section_name=sec.name,
                zone_type=sec.zone_type,
                color_hex=sec.color_hex,
                row_label=es.seat.row_label,
                seat_number=es.seat.seat_number,
                label=es.seat.label,
                price=es.price,
                status=effective_status,
                pos_x=es.seat.pos_x,
                pos_y=es.seat.pos_y,
                pos_z=es.seat.pos_z,
                view_angle=es.seat.view_angle,
                stage_distance=es.seat.stage_distance,
                locked_by_me=locked_by_me,
                lock_expires_at=lock.expires_at if lock is not None else None,
            )
        )

    sections_out = [
        EventSectionAvailability(
            id=b["id"],
            name=b["name"],
            zone_type=b["zone_type"],
            color_hex=b["color_hex"],
            available_count=b["available_count"],
            total_count=b["total_count"],
            min_price=min(b["prices"]),
            max_price=max(b["prices"]),
        )
        for b in sorted(section_buckets.values(), key=lambda x: x["display_order"])
    ]

    total_count = len(seat_items)
    booked_count = sum(1 for item in seat_items if item.status == "booked")
    available_count = sum(1 for item in seat_items if item.status == "available")

    return EventSeatsResponse(
        event_id=event.id,
        venue_name=event.venue,
        stage_label=event.venue_ref.stage_label if event.venue_ref else "MAIN STAGE",
        layout_type=event.venue_ref.layout_type if event.venue_ref else "arena",
        total_seats=total_count,
        available_seats=available_count,
        booked_seats=booked_count,
        sections=sections_out,
        seats=seat_items,
    )


def get_seat_preview(
    db: Session,
    *,
    event_id: uuid.UUID,
    seat_id: uuid.UUID,
) -> SeatPreviewResponse:
    event_seat = db.scalar(
        select(EventSeat)
        .options(joinedload(EventSeat.seat).joinedload(Seat.section))
        .where(
            EventSeat.event_id == event_id,
            or_(EventSeat.id == seat_id, EventSeat.seat_id == seat_id),
        )
    )
    if event_seat is None:
        raise NotFoundError("Seat not found for this event")

    seat = event_seat.seat
    section = seat.section
    return SeatPreviewResponse(
        seat_id=event_seat.id,
        label=seat.label,
        section=section.name,
        zone_type=section.zone_type,
        row=seat.row_label,
        seat_number=str(seat.seat_number),
        price=event_seat.price,
        status=event_seat.status,
        pos_x=seat.pos_x,
        pos_y=seat.pos_y,
        pos_z=seat.pos_z,
        stage_distance=seat.stage_distance,
        view_angle=seat.view_angle,
    )
