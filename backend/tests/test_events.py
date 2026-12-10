from datetime import UTC, datetime, timedelta
from decimal import Decimal
import uuid

from app.models.booking import Booking
from app.models.event import Event
from app.models.user import User


def _future_iso(days: int = 10) -> str:
    return (datetime.now(UTC) + timedelta(days=days)).isoformat()


def _past_iso(days: int = 2) -> str:
    return (datetime.now(UTC) - timedelta(days=days)).isoformat()


def _event_payload(**overrides) -> dict:
    payload = {
        "event_code": "CONCERT-001",
        "name": "Live Music Night",
        "venue": "Jaipur Arena",
        "category": "Concert",
        "starts_at": _future_iso(10),
        "ticket_price": 999.00,
        "available_seats": 250,
        "description": "An evening of live music.",
    }
    payload.update(overrides)
    return payload


def test_admin_only_event_management_rejects_anonymous_and_standard_users(
    client, user_token_factory, admin_headers
):
    user_headers = user_token_factory(email="fan@example.com")
    payload = _event_payload()

    assert client.post("/api/events", json=payload).status_code == 401
    assert (
        client.post("/api/events", json=payload, headers=user_headers).status_code == 403
    )

    created = client.post("/api/events", json=payload, headers=admin_headers)
    assert created.status_code == 201
    event_id = created.json()["id"]

    assert (
        client.put(
            f"/api/events/{event_id}",
            json={"name": "Hijacked"},
            headers=user_headers,
        ).status_code
        == 403
    )
    assert (
        client.post(
            f"/api/events/{event_id}/add-seats",
            json={"seats": 10},
            headers=user_headers,
        ).status_code
        == 403
    )
    assert (
        client.delete(f"/api/events/{event_id}", headers=user_headers).status_code
        == 403
    )
    assert (
        client.get("/api/admin/events", headers=user_headers).status_code == 403
    )


def test_create_event_rejects_duplicate_code_case_insensitively(client, admin_headers):
    first = client.post("/api/events", json=_event_payload(), headers=admin_headers)
    assert first.status_code == 201

    duplicate = client.post(
        "/api/events",
        json=_event_payload(event_code="concert-001", name="Different Name"),
        headers=admin_headers,
    )
    assert duplicate.status_code == 409
    assert "event code" in duplicate.json()["detail"].lower()


def test_public_events_list_returns_only_upcoming_ordered_and_detail_works(
    client, db_session, admin_headers
):
    past_event = Event(
        event_code="PAST-001",
        name="Yesterday Show",
        venue="Old Hall",
        category="Concert",
        starts_at=datetime.now(UTC) - timedelta(days=1),
        ticket_price=Decimal("499.00"),
        available_seats=50,
    )
    db_session.add(past_event)
    db_session.commit()

    later = client.post(
        "/api/events",
        json=_event_payload(event_code="CONCERT-020", name="Later Concert", starts_at=_future_iso(20)),
        headers=admin_headers,
    )
    sooner = client.post(
        "/api/events",
        json=_event_payload(event_code="CONCERT-005", name="Sooner Concert", starts_at=_future_iso(5)),
        headers=admin_headers,
    )
    assert later.status_code == 201 and sooner.status_code == 201

    res = client.get("/api/events")
    assert res.status_code == 200
    names = [item["name"] for item in res.json()]
    assert names == ["Sooner Concert", "Later Concert"]

    detail = client.get(f"/api/events/{sooner.json()['id']}")
    assert detail.status_code == 200
    assert detail.json()["event_code"] == "CONCERT-005"
    assert detail.json()["ticket_price"] == 999.0

    missing = client.get(f"/api/events/{uuid.uuid4()}")
    assert missing.status_code == 404

    admin_list = client.get("/api/admin/events", headers=admin_headers)
    assert admin_list.status_code == 200
    assert len(admin_list.json()) == 3


def test_search_events_by_name_venue_category_dates_and_price(client, admin_headers):
    client.post(
        "/api/events",
        json=_event_payload(
            event_code="ROCK-1",
            name="Jaipur Rock Night",
            venue="Jaipur Arena",
            category="Concert",
            starts_at=_future_iso(3),
            ticket_price=750.00,
        ),
        headers=admin_headers,
    )
    client.post(
        "/api/events",
        json=_event_payload(
            event_code="JAZZ-1",
            name="Mumbai Jazz Evening",
            venue="NCPA Mumbai",
            category="Concert",
            starts_at=_future_iso(12),
            ticket_price=1800.00,
        ),
        headers=admin_headers,
    )
    client.post(
        "/api/events",
        json=_event_payload(
            event_code="TECH-1",
            name="Indie Acoustic Gala",
            venue="Bengaluru Stage",
            category="Festival",
            starts_at=_future_iso(25),
            ticket_price=1200.00,
        ),
        headers=admin_headers,
    )

    by_name = client.get("/api/events/search", params={"name": "rock"})
    assert by_name.status_code == 200
    assert [e["event_code"] for e in by_name.json()] == ["ROCK-1"]

    by_venue = client.get("/api/events/search", params={"venue": "mumbai"})
    assert [e["event_code"] for e in by_venue.json()] == ["JAZZ-1"]

    by_category = client.get("/api/events/search", params={"category": "Festival"})
    assert [e["event_code"] for e in by_category.json()] == ["TECH-1"]

    by_price = client.get(
        "/api/events/search", params={"min_price": 800, "max_price": 1500}
    )
    assert [e["event_code"] for e in by_price.json()] == ["TECH-1"]

    start_date = (datetime.now(UTC) + timedelta(days=10)).date().isoformat()
    end_date = (datetime.now(UTC) + timedelta(days=15)).date().isoformat()
    by_dates = client.get(
        "/api/events/search",
        params={"start_date": start_date, "end_date": end_date},
    )
    assert [e["event_code"] for e in by_dates.json()] == ["JAZZ-1"]


def test_update_event_and_add_seats(client, admin_headers):
    created = client.post("/api/events", json=_event_payload(), headers=admin_headers)
    event_id = created.json()["id"]

    updated = client.put(
        f"/api/events/{event_id}",
        json={"venue": "Jaipur Grand Dome", "ticket_price": 1199.50},
        headers=admin_headers,
    )
    assert updated.status_code == 200
    assert updated.json()["venue"] == "Jaipur Grand Dome"
    assert updated.json()["ticket_price"] == 1199.5

    added = client.post(
        f"/api/events/{event_id}/add-seats",
        json={"seats": 50},
        headers=admin_headers,
    )
    assert added.status_code == 200
    assert added.json()["available_seats"] == 300

    for bad_seats in (0, -5, 2.5, True):
        bad_res = client.post(
            f"/api/events/{event_id}/add-seats",
            json={"seats": bad_seats},
            headers=admin_headers,
        )
        assert bad_res.status_code == 422


def test_delete_event_succeeds_without_bookings_and_blocks_when_any_booking_exists(
    client, db_session, admin_headers
):
    deletable = client.post(
        "/api/events",
        json=_event_payload(event_code="DEL-1"),
        headers=admin_headers,
    ).json()
    del_res = client.delete(f"/api/events/{deletable['id']}", headers=admin_headers)
    assert del_res.status_code == 204
    assert client.get(f"/api/events/{deletable['id']}").status_code == 404

    protected = client.post(
        "/api/events",
        json=_event_payload(event_code="KEEP-1"),
        headers=admin_headers,
    ).json()

    user = User(
        name="Booker",
        email="booker@example.com",
        password_hash="hashed",
    )
    db_session.add(user)
    db_session.flush()
    booking = Booking(
        user_id=user.id,
        event_id=uuid.UUID(protected["id"]),
        tickets=1,
        unit_price_at_booking=Decimal("999.00"),
        total_price=Decimal("999.00"),
        status="cancelled",
    )
    db_session.add(booking)
    db_session.commit()

    blocked = client.delete(f"/api/events/{protected['id']}", headers=admin_headers)
    assert blocked.status_code == 409
    assert "booking" in blocked.json()["detail"].lower()
    assert client.get(f"/api/events/{protected['id']}").status_code == 200
