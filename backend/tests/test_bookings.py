from concurrent.futures import ThreadPoolExecutor
from datetime import UTC, datetime, timedelta
from decimal import Decimal
import threading
import uuid

from sqlalchemy import select

from app.core.exceptions import BusinessRuleError, ConflictError
from app.database import SessionLocal
from app.models.booking import Booking, BookingHistory
from app.models.event import Event
from app.models.user import User
from app.services.booking_service import book_tickets, cancel_booking


def _create_event(client, admin_headers, **overrides) -> dict:
    payload = {
        "event_code": f"EVT-{uuid.uuid4().hex[:8].upper()}",
        "name": "Acoustic Sunset Concert",
        "venue": "Jaipur Arena",
        "category": "Concert",
        "starts_at": (datetime.now(UTC) + timedelta(days=7)).isoformat(),
        "ticket_price": 999.00,
        "available_seats": 10,
        "description": "Live acoustic night.",
    }
    payload.update(overrides)
    res = client.post("/api/events", json=payload, headers=admin_headers)
    assert res.status_code == 201
    return res.json()


def test_valid_booking_decrements_seats_and_updates_dashboard(
    client, user_token_factory, admin_headers
):
    user_headers = user_token_factory(email="buyer@example.com")
    event = _create_event(
        client, admin_headers, ticket_price=999.50, available_seats=10
    )

    res = client.post(
        f"/api/events/{event['id']}/book",
        json={"tickets": 3},
        headers=user_headers,
    )
    assert res.status_code == 201
    booking = res.json()
    assert booking["event_id"] == event["id"]
    assert booking["event_name"] == "Acoustic Sunset Concert"
    assert booking["tickets"] == 3
    assert booking["unit_price_at_booking"] == 999.5
    assert booking["total_price"] == 2998.5
    assert booking["status"] == "confirmed"

    updated_event = client.get(f"/api/events/{event['id']}").json()
    assert updated_event["available_seats"] == 7

    dash = client.get("/api/admin/dashboard", headers=admin_headers).json()
    assert dash == {"total_events": 1, "total_bookings": 1, "available_seats": 7}


def test_invalid_quantities_and_excess_and_past_event_do_not_change_seats(
    client, db_session, user_token_factory, admin_headers
):
    user_headers = user_token_factory(email="buyer2@example.com")
    event = _create_event(client, admin_headers, available_seats=5)

    for bad_qty in (0, -2, 1.5, 2.0, True, "2"):
        res = client.post(
            f"/api/events/{event['id']}/book",
            json={"tickets": bad_qty},
            headers=user_headers,
        )
        assert res.status_code == 422

    too_many = client.post(
        f"/api/events/{event['id']}/book",
        json={"tickets": 6},
        headers=user_headers,
    )
    assert too_many.status_code == 400
    assert "seat" in too_many.json()["detail"].lower()

    assert client.get(f"/api/events/{event['id']}").json()["available_seats"] == 5

    past_event = Event(
        event_code="PAST-EVT-1",
        name="Past Show",
        venue="Old Arena",
        category="Concert",
        starts_at=datetime.now(UTC) - timedelta(hours=2),
        ticket_price=Decimal("500.00"),
        available_seats=20,
    )
    db_session.add(past_event)
    db_session.commit()

    past_res = client.post(
        f"/api/events/{past_event.id}/book",
        json={"tickets": 1},
        headers=user_headers,
    )
    assert past_res.status_code == 400
    assert "past" in past_res.json()["detail"].lower()

    db_session.refresh(past_event)
    assert past_event.available_seats == 20


def test_stored_booking_price_stays_unchanged_after_event_price_update(
    client, user_token_factory, admin_headers
):
    user_headers = user_token_factory(email="pricecheck@example.com")
    event = _create_event(client, admin_headers, ticket_price=800.00, available_seats=10)

    booking = client.post(
        f"/api/events/{event['id']}/book",
        json={"tickets": 2},
        headers=user_headers,
    ).json()

    client.put(
        f"/api/events/{event['id']}",
        json={"ticket_price": 1500.00},
        headers=admin_headers,
    )

    my_bookings = client.get("/api/bookings/me", headers=user_headers).json()
    assert len(my_bookings) == 1
    assert my_bookings[0]["id"] == booking["id"]
    assert my_bookings[0]["unit_price_at_booking"] == 800.0
    assert my_bookings[0]["total_price"] == 1600.0


def test_user_only_sees_own_bookings_and_cannot_cancel_another_users_booking(
    client, user_token_factory, admin_headers
):
    owner_headers = user_token_factory(email="owner@example.com")
    other_headers = user_token_factory(email="other@example.com")
    event = _create_event(client, admin_headers, available_seats=10)

    booking = client.post(
        f"/api/events/{event['id']}/book",
        json={"tickets": 2},
        headers=owner_headers,
    ).json()

    assert client.get("/api/bookings/me", headers=other_headers).json() == []
    assert (
        client.get(f"/api/bookings/{booking['id']}", headers=other_headers).status_code
        == 403
    )
    assert (
        client.post(
            f"/api/bookings/{booking['id']}/cancel", headers=other_headers
        ).status_code
        == 403
    )
    assert client.get(f"/api/events/{event['id']}").json()["available_seats"] == 8


def test_cancellation_after_event_start_rejected_and_valid_cancel_restores_once(
    client, db_session, user_token_factory, admin_headers
):
    user_headers = user_token_factory(email="canceller@example.com")
    event = _create_event(client, admin_headers, available_seats=10)

    booking = client.post(
        f"/api/events/{event['id']}/book",
        json={"tickets": 4},
        headers=user_headers,
    ).json()
    assert client.get(f"/api/events/{event['id']}").json()["available_seats"] == 6

    cancel_res = client.post(
        f"/api/bookings/{booking['id']}/cancel", headers=user_headers
    )
    assert cancel_res.status_code == 200
    assert cancel_res.json()["status"] == "cancelled"
    assert client.get(f"/api/events/{event['id']}").json()["available_seats"] == 10

    double_cancel = client.post(
        f"/api/bookings/{booking['id']}/cancel", headers=user_headers
    )
    assert double_cancel.status_code == 409
    assert client.get(f"/api/events/{event['id']}").json()["available_seats"] == 10

    # Test cancelling after event start time
    booking2 = client.post(
        f"/api/events/{event['id']}/book",
        json={"tickets": 2},
        headers=user_headers,
    ).json()
    event_row = db_session.get(Event, uuid.UUID(event["id"]))
    event_row.starts_at = datetime.now(UTC) - timedelta(minutes=1)
    db_session.commit()

    late_cancel = client.post(
        f"/api/bookings/{booking2['id']}/cancel", headers=user_headers
    )
    assert late_cancel.status_code == 400
    db_session.refresh(event_row)
    assert event_row.available_seats == 8


def test_concurrent_bookings_cannot_oversell_event(db_session):
    user = User(name="Concurrent User", email="concurrent@example.com", password_hash="x")
    event = Event(
        event_code="RACE-001",
        name="Limited Concert",
        venue="Small Club",
        category="Concert",
        starts_at=datetime.now(UTC) + timedelta(days=3),
        ticket_price=Decimal("500.00"),
        available_seats=3,
    )
    db_session.add_all([user, event])
    db_session.commit()

    user_id = user.id
    event_id = event.id
    worker_count = 8
    barrier = threading.Barrier(worker_count)

    def attempt_booking():
        session = SessionLocal()
        try:
            barrier.wait(timeout=5)
            book_tickets(session, user_id=user_id, event_id=event_id, tickets=1)
            return "ok"
        except BusinessRuleError:
            return "rejected"
        finally:
            session.close()

    with ThreadPoolExecutor(max_workers=worker_count) as pool:
        results = list(pool.map(lambda _: attempt_booking(), range(worker_count)))

    assert results.count("ok") == 3
    assert results.count("rejected") == 5

    db_session.expire_all()
    refreshed_event = db_session.get(Event, event_id)
    assert refreshed_event.available_seats == 0

    confirmed_bookings = db_session.scalars(
        select(Booking).where(Booking.event_id == event_id, Booking.status == "confirmed")
    ).all()
    assert len(confirmed_bookings) == 3


def test_concurrent_cancellations_restore_seats_exactly_once(db_session):
    user = User(name="Cancel Racer", email="cancelrace@example.com", password_hash="x")
    event = Event(
        event_code="CANCEL-RACE-001",
        name="Race Cancel Show",
        venue="Club",
        category="Concert",
        starts_at=datetime.now(UTC) + timedelta(days=3),
        ticket_price=Decimal("400.00"),
        available_seats=10,
    )
    db_session.add_all([user, event])
    db_session.commit()

    booking = book_tickets(db_session, user_id=user.id, event_id=event.id, tickets=4)
    booking_id = booking.id
    user_id = user.id
    event_id = event.id

    worker_count = 5
    barrier = threading.Barrier(worker_count)

    def attempt_cancel():
        session = SessionLocal()
        try:
            barrier.wait(timeout=5)
            cancel_booking(session, user_id=user_id, booking_id=booking_id)
            return "cancelled"
        except ConflictError:
            return "already_cancelled"
        finally:
            session.close()

    with ThreadPoolExecutor(max_workers=worker_count) as pool:
        results = list(pool.map(lambda _: attempt_cancel(), range(worker_count)))

    assert results.count("cancelled") == 1
    assert results.count("already_cancelled") == 4

    db_session.expire_all()
    refreshed_event = db_session.get(Event, event_id)
    assert refreshed_event.available_seats == 10

    history_actions = db_session.scalars(
        select(BookingHistory.action).where(BookingHistory.booking_id == booking_id)
    ).all()
    assert sorted(history_actions) == ["cancelled", "created"]
