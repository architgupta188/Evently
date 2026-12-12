from concurrent.futures import ThreadPoolExecutor
from datetime import UTC, datetime, timedelta
import threading
import uuid


def _future_iso(days: int = 10) -> str:
    return (datetime.now(UTC) + timedelta(days=days)).isoformat()


def _create_mapped_event_and_seats(client, admin_headers, *, code: str):
    venues = client.get("/api/venues").json()
    arena = next(v for v in venues if v["layout_type"] == "arena")
    event = client.post(
        "/api/events",
        json={
            "event_code": code,
            "name": "Neon Soundwave Live",
            "venue": arena["name"],
            "venue_id": arena["id"],
            "category": "Live Concerts",
            "starts_at": _future_iso(10),
            "ticket_price": 1000.00,
            "available_seats": arena["total_seats"],
            "zone_prices": {"VIP": 2000.00, "Premium": 1500.00, "General": 1000.00},
        },
        headers=admin_headers,
    ).json()
    seats = client.get(f"/api/events/{event['id']}/seats").json()["seats"]
    return event, seats


def test_user_can_lock_and_release_seats_and_conflicts_with_other_users(
    client, user_token_factory, admin_headers
):
    event, seats = _create_mapped_event_and_seats(client, admin_headers, code="LOCK-101")
    seat1 = seats[0]["id"]
    seat2 = seats[1]["id"]
    seat3 = seats[2]["id"]

    u1_headers = user_token_factory(email="holder1@example.com")
    u2_headers = user_token_factory(email="holder2@example.com")

    # User 1 locks seat1 + seat2
    lock_res = client.post(
        f"/api/events/{event['id']}/seat-locks",
        json={"seat_ids": [seat1, seat2]},
        headers=u1_headers,
    )
    assert lock_res.status_code == 201
    lock_body = lock_res.json()
    assert lock_body["lock_id"]
    assert set(lock_body["seat_ids"]) == {seat1, seat2}
    assert 290 <= lock_body["remaining_seconds"] <= 300

    # User 2 cannot lock held seat1
    conflict_res = client.post(
        f"/api/events/{event['id']}/seat-locks",
        json={"seat_ids": [seat1, seat3]},
        headers=u2_headers,
    )
    assert conflict_res.status_code == 409

    # Availability endpoint exposes locked state without exposing user1 PII
    avail_u2 = client.get(
        f"/api/events/{event['id']}/seats/availability", headers=u2_headers
    )
    assert avail_u2.status_code == 200
    avail_data = avail_u2.json()
    seat1_view = next(s for s in avail_data["seats"] if s["id"] == seat1)
    assert seat1_view["status"] == "locked"
    assert seat1_view["locked_by_me"] is False
    assert "user_id" not in seat1_view
    assert "holder1@example.com" not in avail_u2.text

    # User 1 sees locked_by_me=True and GET /api/seat-locks/me
    my_locks = client.get("/api/seat-locks/me", headers=u1_headers)
    assert my_locks.status_code == 200
    assert len(my_locks.json()) == 1
    assert set(my_locks.json()[0]["seat_ids"]) == {seat1, seat2}

    # User 2 cannot release User 1's lock
    forbid_release = client.delete(
        f"/api/seat-locks/{lock_body['lock_id']}", headers=u2_headers
    )
    assert forbid_release.status_code == 403

    # User 1 releases own lock -> User 2 can now acquire seat1
    release_res = client.delete(
        f"/api/seat-locks/{lock_body['lock_id']}", headers=u1_headers
    )
    assert release_res.status_code == 200

    u2_lock = client.post(
        f"/api/events/{event['id']}/seat-locks",
        json={"seat_ids": [seat1]},
        headers=u2_headers,
    )
    assert u2_lock.status_code == 201


def test_booked_seats_cannot_be_locked_and_expired_locks_cannot_book(
    client, db_session, user_token_factory, admin_headers
):
    from sqlalchemy import update
    from app.models.seat_lock import SeatLock

    event, seats = _create_mapped_event_and_seats(client, admin_headers, code="LOCK-EXP")
    seat1 = seats[0]["id"]
    seat2 = seats[1]["id"]

    u1_headers = user_token_factory(email="exp1@example.com")
    u2_headers = user_token_factory(email="exp2@example.com")

    # User 1 locks seat1, confirms booking with lock_id -> converts lock to booked
    lock1 = client.post(
        f"/api/events/{event['id']}/seat-locks",
        json={"seat_ids": [seat1]},
        headers=u1_headers,
    ).json()

    booked = client.post(
        f"/api/events/{event['id']}/book",
        json={"seat_ids": [seat1], "lock_id": lock1["lock_id"]},
        headers=u1_headers,
    )
    assert booked.status_code == 201

    # Already booked seat1 cannot be locked by User 2
    lock_booked = client.post(
        f"/api/events/{event['id']}/seat-locks",
        json={"seat_ids": [seat1]},
        headers=u2_headers,
    )
    assert lock_booked.status_code == 409

    # User 1 locks seat2, then expires after 5 minutes
    lock2 = client.post(
        f"/api/events/{event['id']}/seat-locks",
        json={"seat_ids": [seat2]},
        headers=u1_headers,
    ).json()

    db_session.execute(
        update(SeatLock)
        .where(SeatLock.lock_group_id == uuid.UUID(lock2["lock_id"]))
        .values(expires_at=datetime.now(UTC) - timedelta(seconds=10))
    )
    db_session.commit()

    # User 1 cannot confirm booking using expired lock (with or without lock_id)
    expired_book = client.post(
        f"/api/events/{event['id']}/book",
        json={"seat_ids": [seat2], "lock_id": lock2["lock_id"]},
        headers=u1_headers,
    )
    assert expired_book.status_code == 409

    # Seat2 becomes available for User 2 automatically once expired
    u2_lock2 = client.post(
        f"/api/events/{event['id']}/seat-locks",
        json={"seat_ids": [seat2]},
        headers=u2_headers,
    )
    assert u2_lock2.status_code == 201


def test_concurrent_seat_lock_requests_allow_only_one_holder(
    client, db_session, admin_headers
):
    from app.core.exceptions import ConflictError
    from app.database import SessionLocal
    from app.models.user import User
    from app.services.seat_lock_service import acquire_seat_lock

    event, seats = _create_mapped_event_and_seats(client, admin_headers, code="LOCK-RACE")
    target_seat = uuid.UUID(seats[0]["id"])
    event_id = uuid.UUID(event["id"])

    users = []
    for i in range(6):
        u = User(name=f"Locker {i}", email=f"locker{i}@example.com", password_hash="x")
        db_session.add(u)
        users.append(u)
    db_session.commit()
    user_ids = [u.id for u in users]

    barrier = threading.Barrier(6)

    def race_lock(uid: uuid.UUID):
        s = SessionLocal()
        try:
            barrier.wait(timeout=5)
            acquire_seat_lock(s, user_id=uid, event_id=event_id, seat_ids=[target_seat])
            return "locked"
        except ConflictError:
            return "conflict"
        finally:
            s.close()

    with ThreadPoolExecutor(max_workers=6) as pool:
        results = list(pool.map(race_lock, user_ids))

    assert results.count("locked") == 1
    assert results.count("conflict") == 5


def test_lock_replacement_and_failed_booking_rollback_preserves_inventory(
    client, db_session, user_token_factory, admin_headers
):
    from sqlalchemy import select
    from app.models.seat_lock import SeatLock

    event, seats = _create_mapped_event_and_seats(client, admin_headers, code="LOCK-RB")
    seat1 = seats[0]["id"]
    seat2 = seats[1]["id"]
    seat3 = seats[2]["id"]

    u1_headers = user_token_factory(email="replace1@example.com")

    # Lock seat1, then extend/replace selection to [seat1, seat2]
    first = client.post(
        f"/api/events/{event['id']}/seat-locks",
        json={"seat_ids": [seat1]},
        headers=u1_headers,
    )
    assert first.status_code == 201

    second = client.post(
        f"/api/events/{event['id']}/seat-locks",
        json={"seat_ids": [seat1, seat2]},
        headers=u1_headers,
    )
    assert second.status_code == 201
    second_lock_id = second.json()["lock_id"]
    assert set(second.json()["seat_ids"]) == {seat1, seat2}

    # Attempt booking with seat3 which isn't covered by second_lock_id -> must fail cleanly & roll back
    fail_book = client.post(
        f"/api/events/{event['id']}/book",
        json={"seat_ids": [seat1, seat3], "lock_id": second_lock_id},
        headers=u1_headers,
    )
    assert fail_book.status_code == 409

    # Lock for seat1+seat2 remains intact/active and event available_seats wasn't decremented
    active_rows = db_session.scalars(
        select(SeatLock).where(SeatLock.status == "active")
    ).all()
    assert {str(r.seat_id) for r in active_rows} == {seat1, seat2}
    event_after = client.get(f"/api/events/{event['id']}").json()
    assert event_after["available_seats"] == event["available_seats"]
