from datetime import UTC, datetime, timedelta
from decimal import Decimal

import pytest
from sqlalchemy.exc import IntegrityError

from app.models.booking import Booking
from app.models.event import Event
from app.models.user import User
from app.models.venue import BookingSeat, EventSeat, Seat, SeatingSection, Venue


def test_seating_hierarchy_and_active_booking_seat_partial_unique_index(db_session):
    user1 = User(name="U1", email="u1@example.com", password_hash="x")
    user2 = User(name="U2", email="u2@example.com", password_hash="x")
    venue = Venue(
        name="Jaipur Grand Arena",
        city="Jaipur",
        stage_label="MAIN STAGE",
        layout_type="arena",
    )
    db_session.add_all([user1, user2, venue])
    db_session.flush()

    vip = SeatingSection(
        venue_id=venue.id,
        name="VIP",
        zone_type="VIP",
        price_multiplier=Decimal("2.00"),
        color_hex="#F97316",
        display_order=1,
    )
    db_session.add(vip)
    db_session.flush()

    seat_a1 = Seat(
        section_id=vip.id,
        row_label="A",
        seat_number=1,
        label="VIP-A1",
        pos_x=-2.0,
        pos_y=0.2,
        pos_z=2.0,
    )
    db_session.add(seat_a1)
    db_session.flush()

    event = Event(
        event_code="SEAT-MOD-1",
        name="Live Concert",
        venue=venue.name,
        venue_id=venue.id,
        category="Live Concerts",
        starts_at=datetime.now(UTC) + timedelta(days=5),
        ticket_price=Decimal("1000.00"),
        available_seats=1,
    )
    db_session.add(event)
    db_session.flush()

    event_seat = EventSeat(
        event_id=event.id,
        seat_id=seat_a1.id,
        price=Decimal("2000.00"),
        status="available",
    )
    db_session.add(event_seat)
    db_session.commit()

    # Duplicate (event_id, seat_id) must fail
    dup_event_seat = EventSeat(
        event_id=event.id,
        seat_id=seat_a1.id,
        price=Decimal("2000.00"),
        status="available",
    )
    db_session.add(dup_event_seat)
    with pytest.raises(IntegrityError):
        db_session.commit()
    db_session.rollback()

    b1 = Booking(
        user_id=user1.id,
        event_id=event.id,
        tickets=1,
        unit_price_at_booking=Decimal("2000.00"),
        total_price=Decimal("2000.00"),
        status="confirmed",
    )
    b2 = Booking(
        user_id=user2.id,
        event_id=event.id,
        tickets=1,
        unit_price_at_booking=Decimal("2000.00"),
        total_price=Decimal("2000.00"),
        status="confirmed",
    )
    db_session.add_all([b1, b2])
    db_session.flush()

    bs1 = BookingSeat(
        booking_id=b1.id,
        event_seat_id=event_seat.id,
        seat_price_at_booking=Decimal("2000.00"),
        is_active=True,
    )
    db_session.add(bs1)
    db_session.commit()

    # Second active booking_seat for the same event_seat must fail
    bs2_conflict = BookingSeat(
        booking_id=b2.id,
        event_seat_id=event_seat.id,
        seat_price_at_booking=Decimal("2000.00"),
        is_active=True,
    )
    db_session.add(bs2_conflict)
    with pytest.raises(IntegrityError):
        db_session.commit()
    db_session.rollback()

    # Once first booking_seat is deactivated (cancelled), another booking can claim the seat
    bs1_row = db_session.get(BookingSeat, bs1.id)
    bs1_row.is_active = False
    db_session.flush()

    bs2_rebooked = BookingSeat(
        booking_id=b2.id,
        event_seat_id=event_seat.id,
        seat_price_at_booking=Decimal("2000.00"),
        is_active=True,
    )
    db_session.add(bs2_rebooked)
    db_session.commit()
    assert bs2_rebooked.is_active is True
