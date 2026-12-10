from datetime import UTC, datetime, timedelta
from decimal import Decimal

import pytest
from sqlalchemy import delete
from sqlalchemy.exc import IntegrityError

from app.models.booking import Booking, BookingHistory
from app.models.event import Event
from app.models.user import User


def test_create_user_and_enforce_unique_email_and_role_constraint(db_session):
    user = User(
        name="Asha Rao",
        email="asha@example.com",
        password_hash="hashed-secret",
    )
    db_session.add(user)
    db_session.commit()
    db_session.refresh(user)

    assert user.id is not None
    assert user.role == "user"
    assert user.created_at.tzinfo is not None

    duplicate = User(
        name="Another Asha",
        email="asha@example.com",
        password_hash="hashed-secret-2",
    )
    db_session.add(duplicate)
    with pytest.raises(IntegrityError):
        db_session.commit()
    db_session.rollback()

    invalid_role = User(
        name="Bad Role",
        email="badrole@example.com",
        password_hash="hashed-secret-3",
        role="superadmin",
    )
    db_session.add(invalid_role)
    with pytest.raises(IntegrityError):
        db_session.commit()
    db_session.rollback()


def test_create_event_and_enforce_unique_code_and_non_negative_constraints(db_session):
    starts_at = datetime.now(UTC) + timedelta(days=10)
    event = Event(
        event_code="CONCERT-001",
        name="Live Music Night",
        venue="Jaipur Arena",
        category="Concert",
        starts_at=starts_at,
        ticket_price=Decimal("999.50"),
        available_seats=250,
        description="An evening of live music.",
    )
    db_session.add(event)
    db_session.commit()
    db_session.refresh(event)

    assert event.id is not None
    assert event.ticket_price == Decimal("999.50")
    assert event.starts_at.tzinfo is not None
    assert event.created_at.tzinfo is not None
    assert event.updated_at.tzinfo is not None

    duplicate_code = Event(
        event_code="CONCERT-001",
        name="Duplicate Code Show",
        venue="Delhi Dome",
        category="Concert",
        starts_at=starts_at,
        ticket_price=Decimal("500.00"),
        available_seats=100,
    )
    db_session.add(duplicate_code)
    with pytest.raises(IntegrityError):
        db_session.commit()
    db_session.rollback()

    negative_price = Event(
        event_code="CONCERT-002",
        name="Negative Price Show",
        venue="Delhi Dome",
        category="Concert",
        starts_at=starts_at,
        ticket_price=Decimal("-1.00"),
        available_seats=100,
    )
    db_session.add(negative_price)
    with pytest.raises(IntegrityError):
        db_session.commit()
    db_session.rollback()

    negative_seats = Event(
        event_code="CONCERT-003",
        name="Negative Seats Show",
        venue="Delhi Dome",
        category="Concert",
        starts_at=starts_at,
        ticket_price=Decimal("100.00"),
        available_seats=-5,
    )
    db_session.add(negative_seats)
    with pytest.raises(IntegrityError):
        db_session.commit()
    db_session.rollback()


def test_booking_constraints_and_event_delete_restricted_when_booking_exists(db_session):
    user = User(
        name="Rohan Mehta",
        email="rohan@example.com",
        password_hash="hashed-secret",
    )
    event = Event(
        event_code="CONCERT-010",
        name="Indie Nights",
        venue="Mumbai Stadium",
        category="Concert",
        starts_at=datetime.now(UTC) + timedelta(days=5),
        ticket_price=Decimal("1250.25"),
        available_seats=100,
    )
    db_session.add_all([user, event])
    db_session.commit()

    booking = Booking(
        user_id=user.id,
        event_id=event.id,
        tickets=2,
        unit_price_at_booking=Decimal("1250.25"),
        total_price=Decimal("2500.50"),
        status="cancelled",
    )
    db_session.add(booking)
    db_session.flush()

    history = BookingHistory(
        booking_id=booking.id,
        action="created",
    )
    db_session.add(history)
    db_session.commit()
    db_session.refresh(booking)

    assert booking.booked_at.tzinfo is not None
    assert booking.total_price == Decimal("2500.50")

    bad_qty = Booking(
        user_id=user.id,
        event_id=event.id,
        tickets=0,
        unit_price_at_booking=Decimal("1250.25"),
        total_price=Decimal("0.00"),
        status="confirmed",
    )
    db_session.add(bad_qty)
    with pytest.raises(IntegrityError):
        db_session.commit()
    db_session.rollback()

    bad_status = Booking(
        user_id=user.id,
        event_id=event.id,
        tickets=1,
        unit_price_at_booking=Decimal("1250.25"),
        total_price=Decimal("1250.25"),
        status="pending",
    )
    db_session.add(bad_status)
    with pytest.raises(IntegrityError):
        db_session.commit()
    db_session.rollback()

    with pytest.raises(IntegrityError):
        db_session.execute(delete(Event).where(Event.id == event.id))
        db_session.commit()
    db_session.rollback()
