from concurrent.futures import ThreadPoolExecutor
from datetime import UTC, datetime, timedelta
from decimal import Decimal
import threading
import uuid

from app.core.exceptions import ConflictError
from app.database import SessionLocal
from app.models.user import User
from app.services.booking_service import book_tickets


def _future_iso(days: int = 10) -> str:
    return (datetime.now(UTC) + timedelta(days=days)).isoformat()


def test_venues_seeded_and_expanded_categories_search(client, admin_headers):
    venues_res = client.get("/api/venues")
    assert venues_res.status_code == 200
    venues = venues_res.json()
    assert len(venues) >= 2
    layout_types = {v["layout_type"] for v in venues}
    assert {"arena", "comedy_club"}.issubset(layout_types)

    arena = next(v for v in venues if v["layout_type"] == "arena")
    comedy = next(v for v in venues if v["layout_type"] == "comedy_club")

    concert_res = client.post(
        "/api/events",
        json={
            "event_code": "LIVE-901",
            "name": "Mumbai Live Concert",
            "venue": arena["name"],
            "venue_id": arena["id"],
            "category": "Live Concerts",
            "starts_at": _future_iso(10),
            "ticket_price": 1000.00,
            "available_seats": 10,
        },
        headers=admin_headers,
    )
    assert concert_res.status_code == 201
    assert concert_res.json()["available_seats"] == arena["total_seats"]

    comedy_res = client.post(
        "/api/events",
        json={
            "event_code": "COMEDY-901",
            "name": "Late Night Stand-up",
            "venue": comedy["name"],
            "venue_id": comedy["id"],
            "category": "Stand-up Comedy",
            "starts_at": _future_iso(12),
            "ticket_price": 600.00,
            "available_seats": 10,
        },
        headers=admin_headers,
    )
    assert comedy_res.status_code == 201
    assert comedy_res.json()["available_seats"] == comedy["total_seats"]

    filtered_comedy = client.get(
        "/api/events/search", params={"category": "Stand-up Comedy"}
    )
    assert filtered_comedy.status_code == 200
    assert [e["event_code"] for e in filtered_comedy.json()] == ["COMEDY-901"]


def test_seat_map_pricing_zones_booking_qr_and_rebooking_after_cancel(
    client, user_token_factory, admin_headers
):
    venues = client.get("/api/venues").json()
    comedy = next(v for v in venues if v["layout_type"] == "comedy_club")

    created = client.post(
        "/api/events",
        json={
            "event_code": "ZONE-101",
            "name": "Comedy Gala",
            "venue": "Mumbai Comedy Club",
            "venue_id": comedy["id"],
            "category": "Stand-up Comedy",
            "starts_at": _future_iso(14),
            "ticket_price": 500.00,
            "available_seats": 10,
            "zone_prices": {"VIP": 1500.00, "Premium": 900.00, "General": 500.00},
        },
        headers=admin_headers,
    )
    assert created.status_code == 201
    event = created.json()

    seat_map = client.get(f"/api/events/{event['id']}/seats")
    assert seat_map.status_code == 200
    map_data = seat_map.json()
    assert map_data["stage_label"] == "COMEDY STAGE"
    assert map_data["total_seats"] == comedy["total_seats"]
    assert map_data["available_seats"] == comedy["total_seats"]

    vip_seat = next(s for s in map_data["seats"] if s["zone_type"] == "VIP")
    gen_seat = next(s for s in map_data["seats"] if s["zone_type"] == "General")
    assert vip_seat["price"] == 1500.0
    assert gen_seat["price"] == 500.0
    assert vip_seat["status"] == "available"

    user1_headers = user_token_factory(email="seatbuyer1@example.com")
    user2_headers = user_token_factory(email="seatbuyer2@example.com")

    book_res = client.post(
        f"/api/events/{event['id']}/book",
        json={"seat_ids": [vip_seat["id"], gen_seat["id"]]},
        headers=user1_headers,
    )
    assert book_res.status_code == 201
    booking = book_res.json()
    assert booking["tickets"] == 2
    assert booking["total_price"] == 2000.0
    assert len(booking["seats"]) == 2
    assert booking["qr_payload"]
    assert booking["id"] in booking["qr_payload"]

    # Map now reflects booked status
    updated_map = client.get(f"/api/events/{event['id']}/seats").json()
    assert updated_map["booked_seats"] == 2
    vip_after = next(s for s in updated_map["seats"] if s["id"] == vip_seat["id"])
    assert vip_after["status"] == "booked"

    # Second user cannot book already-booked seat
    conflict_res = client.post(
        f"/api/events/{event['id']}/book",
        json={"seat_ids": [vip_seat["id"]]},
        headers=user2_headers,
    )
    assert conflict_res.status_code == 409

    # User 1 cancels booking -> seat returns to available -> User 2 can book it
    cancel_res = client.post(
        f"/api/bookings/{booking['id']}/cancel", headers=user1_headers
    )
    assert cancel_res.status_code == 200
    assert cancel_res.json()["status"] == "cancelled"

    rebook_res = client.post(
        f"/api/events/{event['id']}/book",
        json={"seat_ids": [vip_seat["id"]]},
        headers=user2_headers,
    )
    assert rebook_res.status_code == 201
    assert rebook_res.json()["total_price"] == 1500.0


def test_concurrent_users_cannot_book_same_seat_and_opposite_order_no_deadlock(
    client, db_session, admin_headers
):
    venues = client.get("/api/venues").json()
    comedy = next(v for v in venues if v["layout_type"] == "comedy_club")

    event = client.post(
        "/api/events",
        json={
            "event_code": "CONC-SEAT-1",
            "name": "Concurrent Seat Show",
            "venue": "Comedy Stage",
            "venue_id": comedy["id"],
            "category": "Stand-up Comedy",
            "starts_at": _future_iso(8),
            "ticket_price": 750.00,
            "available_seats": 10,
        },
        headers=admin_headers,
    ).json()

    seats = client.get(f"/api/events/{event['id']}/seats").json()["seats"]
    target_seat_id = uuid.UUID(seats[0]["id"])
    pair_a = uuid.UUID(seats[1]["id"])
    pair_b = uuid.UUID(seats[2]["id"])

    users = []
    for idx in range(6):
        u = User(
            name=f"Racer {idx}",
            email=f"racer{idx}@example.com",
            password_hash="x",
        )
        db_session.add(u)
        users.append(u)
    db_session.commit()
    user_ids = [u.id for u in users]
    event_id = uuid.UUID(event["id"])

    barrier = threading.Barrier(6)

    def race_single_seat(uid: uuid.UUID):
        session = SessionLocal()
        try:
            barrier.wait(timeout=5)
            book_tickets(
                session,
                user_id=uid,
                event_id=event_id,
                seat_ids=[target_seat_id],
            )
            return "booked"
        except ConflictError:
            return "conflict"
        finally:
            session.close()

    with ThreadPoolExecutor(max_workers=6) as pool:
        results = list(pool.map(race_single_seat, user_ids))

    assert results.count("booked") == 1
    assert results.count("conflict") == 5

    # Reverse-order seat pair race (deadlock prevention)
    pair_barrier = threading.Barrier(2)

    def race_pair(args):
        uid, ordered_ids = args
        session = SessionLocal()
        try:
            pair_barrier.wait(timeout=5)
            book_tickets(
                session,
                user_id=uid,
                event_id=event_id,
                seat_ids=ordered_ids,
            )
            return "booked"
        except ConflictError:
            return "conflict"
        finally:
            session.close()

    with ThreadPoolExecutor(max_workers=2) as pool:
        pair_results = list(
            pool.map(
                race_pair,
                [(user_ids[0], [pair_a, pair_b]), (user_ids[1], [pair_b, pair_a])],
            )
        )

    assert sorted(pair_results) == ["booked", "conflict"]


def test_add_seats_on_mapped_event_creates_real_event_seats(client, admin_headers):
    venues = client.get("/api/venues").json()
    comedy = next(v for v in venues if v["layout_type"] == "comedy_club")
    initial_total = comedy["total_seats"]

    event = client.post(
        "/api/events",
        json={
            "event_code": "ADD-MAP-1",
            "name": "Expandable Show",
            "venue": comedy["name"],
            "venue_id": comedy["id"],
            "category": "Stand-up Comedy",
            "starts_at": _future_iso(15),
            "ticket_price": 500.00,
            "available_seats": 0,
        },
        headers=admin_headers,
    ).json()

    add_res = client.post(
        f"/api/events/{event['id']}/add-seats",
        json={"seats": 5},
        headers=admin_headers,
    )
    assert add_res.status_code == 200
    assert add_res.json()["available_seats"] == initial_total + 5

    seat_map = client.get(f"/api/events/{event['id']}/seats").json()
    assert seat_map["total_seats"] == initial_total + 5
    assert seat_map["available_seats"] == initial_total + 5
