from datetime import UTC, datetime, timedelta
import uuid


def _future_iso(days: int = 10) -> str:
    return (datetime.now(UTC) + timedelta(days=days)).isoformat()


def _create_mapped_event(client, admin_headers, *, code: str, layout: str = "arena"):
    venues = client.get("/api/venues").json()
    venue = next(v for v in venues if v["layout_type"] == layout)
    res = client.post(
        "/api/events",
        json={
            "event_code": code,
            "name": "Seat Preview Showcase",
            "venue": venue["name"],
            "venue_id": venue["id"],
            "category": "Live Concerts",
            "starts_at": _future_iso(10),
            "ticket_price": 1000.00,
            "available_seats": venue["total_seats"],
            "zone_prices": {"VIP": 2000.00, "Premium": 1500.00, "General": 1000.00},
        },
        headers=admin_headers,
    )
    assert res.status_code == 201
    return res.json()


def test_seat_preview_returns_metadata_and_handles_invalid_or_cross_event_seats(
    client, db_session, admin_headers
):
    from app.models.venue import EventSeat, Seat

    event_a = _create_mapped_event(client, admin_headers, code="PREV-A1", layout="arena")
    event_b = _create_mapped_event(client, admin_headers, code="PREV-B1", layout="comedy_club")

    seats_a = client.get(f"/api/events/{event_a['id']}/seats").json()["seats"]
    seats_b = client.get(f"/api/events/{event_b['id']}/seats").json()["seats"]

    vip_seat = next(s for s in seats_a if s["zone_type"] == "VIP")
    gen_seat = next(s for s in seats_a if s["zone_type"] == "General")
    other_event_seat = seats_b[0]

    # Valid seat returns accurate preview payload
    res = client.get(f"/api/events/{event_a['id']}/seats/{vip_seat['id']}/preview")
    assert res.status_code == 200
    body = res.json()
    assert body["seat_id"] == vip_seat["id"]
    assert body["section"] == "VIP"
    assert body["row"] == vip_seat["row_label"]
    assert body["seat_number"] == str(vip_seat["seat_number"])
    assert body["price"] == 2000.0
    assert body["stage_distance"] is not None and body["stage_distance"] > 0
    assert body["view_angle"] is not None

    # Distance further away in General than VIP
    gen_res = client.get(f"/api/events/{event_a['id']}/seats/{gen_seat['id']}/preview")
    assert gen_res.status_code == 200
    assert gen_res.json()["stage_distance"] > body["stage_distance"]

    # Non-existent seat UUID returns 404
    missing_res = client.get(
        f"/api/events/{event_a['id']}/seats/{uuid.uuid4()}/preview"
    )
    assert missing_res.status_code == 404

    # Seat belonging to another event is rejected (404)
    cross_res = client.get(
        f"/api/events/{event_a['id']}/seats/{other_event_seat['id']}/preview"
    )
    assert cross_res.status_code == 404

    # Missing optional viewing metadata in DB is handled gracefully (null or computed without error)
    es_row = db_session.get(EventSeat, uuid.UUID(vip_seat["id"]))
    seat_row = db_session.get(Seat, es_row.seat_id)
    seat_row.stage_distance = None
    seat_row.view_angle = None
    db_session.commit()

    graceful_res = client.get(
        f"/api/events/{event_a['id']}/seats/{vip_seat['id']}/preview"
    )
    assert graceful_res.status_code == 200
    graceful_body = graceful_res.json()
    assert graceful_body["seat_id"] == vip_seat["id"]
    assert graceful_body["stage_distance"] is None or isinstance(
        graceful_body["stage_distance"], (int, float)
    )
