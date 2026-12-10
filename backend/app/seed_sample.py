from datetime import UTC, datetime, timedelta
from decimal import Decimal

from sqlalchemy import select

from app.database import SessionLocal
from app.models.event import Event

SAMPLE_EVENTS = [
    {
        "event_code": "CONCERT-101",
        "name": "Jaipur Indie Sunset Live",
        "venue": "Jaipur Arena",
        "category": "Concert",
        "days_ahead": 14,
        "ticket_price": Decimal("999.00"),
        "available_seats": 180,
        "description": "An open-air evening of indie acoustic and electronic sets under the sunset skyline.",
    },
    {
        "event_code": "CONCERT-102",
        "name": "Mumbai Midnight Jazz Collective",
        "venue": "NCPA Mumbai",
        "category": "Concert",
        "days_ahead": 21,
        "ticket_price": Decimal("1499.00"),
        "available_seats": 90,
        "description": "Contemporary brass quartet and midnight improvisation live at Nariman Point.",
    },
    {
        "event_code": "CONCERT-103",
        "name": "Bengaluru Synthwave Symphony",
        "venue": "Palace Grounds, Bengaluru",
        "category": "Concert",
        "days_ahead": 30,
        "ticket_price": Decimal("1250.00"),
        "available_seats": 240,
        "description": "Analog synthesizers paired with a 12-piece string ensemble.",
    },
    {
        "event_code": "CONCERT-104",
        "name": "Delhi Unplugged Folk & Rock",
        "venue": "JLN Stadium Amphitheatre, New Delhi",
        "category": "Concert",
        "days_ahead": 45,
        "ticket_price": Decimal("799.00"),
        "available_seats": 12,
        "description": "Limited-capacity acoustic stage featuring regional folk fusion artists.",
    },
]


def seed_sample_events() -> int:
    db = SessionLocal()
    created = 0
    try:
        for item in SAMPLE_EVENTS:
            exists = db.scalar(
                select(Event.id).where(Event.event_code == item["event_code"])
            )
            if exists is not None:
                continue
            event = Event(
                event_code=item["event_code"],
                name=item["name"],
                venue=item["venue"],
                category=item["category"],
                starts_at=datetime.now(UTC) + timedelta(days=item["days_ahead"]),
                ticket_price=item["ticket_price"],
                available_seats=item["available_seats"],
                description=item["description"],
            )
            db.add(event)
            created += 1
        db.commit()
    finally:
        db.close()
    return created


if __name__ == "__main__":
    count = seed_sample_events()
    print(f"Seeded {count} sample concert events.")
