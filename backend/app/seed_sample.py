from datetime import UTC, datetime, timedelta
from decimal import Decimal

from sqlalchemy import select

from app.database import SessionLocal
from app.models.event import Event
from app.schemas.event import EventCreate
from app.services.event_service import create_event
from app.services.venue_service import ensure_default_venues

SAMPLE_EVENTS = [
    {
        "event_code": "CONCERT-101",
        "name": "Jaipur Indie Sunset Live",
        "venue": "Jaipur Arena",
        "layout_type": "arena",
        "category": "Live Concerts",
        "days_ahead": 14,
        "ticket_price": Decimal("999.00"),
        "zone_prices": {
            "VIP": Decimal("1999.00"),
            "Premium": Decimal("1499.00"),
            "General": Decimal("999.00"),
        },
        "description": "An open-air evening of indie acoustic and electronic sets under the sunset skyline.",
    },
    {
        "event_code": "CONCERT-102",
        "name": "Mumbai Midnight Jazz Collective",
        "venue": "NCPA Mumbai",
        "layout_type": "arena",
        "category": "Live Concerts",
        "days_ahead": 21,
        "ticket_price": Decimal("1299.00"),
        "zone_prices": {
            "VIP": Decimal("2499.00"),
            "Premium": Decimal("1799.00"),
            "General": Decimal("1299.00"),
        },
        "description": "Contemporary brass quartet and midnight improvisation live at Nariman Point.",
    },
    {
        "event_code": "COMEDY-201",
        "name": "Bengaluru Late Night Stand-up",
        "venue": "Bengaluru Comedy Canvas",
        "layout_type": "comedy_club",
        "category": "Stand-up Comedy",
        "days_ahead": 18,
        "ticket_price": Decimal("599.00"),
        "zone_prices": {
            "VIP": Decimal("1299.00"),
            "Premium": Decimal("899.00"),
            "General": Decimal("599.00"),
        },
        "description": "Two hours of sharp observational comedy and live audience riffs.",
    },
    {
        "event_code": "COMEDY-202",
        "name": "Delhi Crowd Work Special",
        "venue": "Delhi Laugh House",
        "layout_type": "comedy_club",
        "category": "Stand-up Comedy",
        "days_ahead": 28,
        "ticket_price": Decimal("499.00"),
        "zone_prices": {
            "VIP": Decimal("1199.00"),
            "Premium": Decimal("799.00"),
            "General": Decimal("499.00"),
        },
        "description": "Unscripted crowd-work headliner set in an intimate club setting.",
    },
]


def seed_sample_events() -> int:
    db = SessionLocal()
    created = 0
    try:
        venues = ensure_default_venues(db)
        venue_by_layout = {v.layout_type: v for v in venues}

        for item in SAMPLE_EVENTS:
            exists = db.scalar(
                select(Event.id).where(Event.event_code == item["event_code"])
            )
            if exists is not None:
                continue

            venue = venue_by_layout[item["layout_type"]]
            payload = EventCreate(
                event_code=item["event_code"],
                name=item["name"],
                venue=item["venue"],
                venue_id=venue.id,
                category=item["category"],
                starts_at=datetime.now(UTC) + timedelta(days=item["days_ahead"]),
                ticket_price=item["ticket_price"],
                available_seats=0,
                zone_prices=item["zone_prices"],
                description=item["description"],
            )
            create_event(db, payload)
            created += 1
    finally:
        db.close()
    return created


if __name__ == "__main__":
    count = seed_sample_events()
    print(f"Seeded {count} sample events with venue seat maps.")
