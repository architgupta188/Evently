from datetime import UTC, datetime, timedelta
import uuid

from sqlalchemy import select

from app.models.waitlist import WaitlistEntry


def _create_waitlist_event(
    client,
    admin_headers,
    *,
    name: str = "Jaipur Indie Sunset Live",
):
    venues = client.get("/api/venues").json()
    arena = next(v for v in venues if v["layout_type"] == "arena")
    starts_at = (datetime.now(UTC) + timedelta(days=20)).isoformat()
    resp = client.post(
        "/api/events",
        headers=admin_headers,
        json={
            "event_code": f"WL-{uuid.uuid4().hex[:6]}",
            "name": name,
            "venue": arena["name"],
            "venue_id": arena["id"],
            "category": "Live Concerts",
            "starts_at": starts_at,
            "ticket_price": 999.0,
            "available_seats": arena["total_seats"],
            "zone_prices": {"VIP": 1999.0, "Premium": 1499.0, "General": 999.0},
        },
    )
    assert resp.status_code == 201, resp.text
    event = resp.json()
    seats = client.get(f"/api/events/{event['id']}/seats").json()["seats"]
    return event, seats


def test_waitlist_join_duplicate_rejection_validation_and_cancel(
    client, admin_headers, user_token_factory
):
    event, all_seats = _create_waitlist_event(client, admin_headers)
    event_id = event["id"]

    vip_ids = [s["id"] for s in all_seats if s["zone_type"] == "VIP"]
    assert len(vip_ids) > 0

    filler_headers = user_token_factory("filler@example.com")
    filler_book = client.post(
        f"/api/events/{event_id}/book",
        headers=filler_headers,
        json={"seat_ids": vip_ids},
    )
    assert filler_book.status_code == 201

    u1_headers = user_token_factory("wl1@example.com")
    u2_headers = user_token_factory("wl2@example.com")

    # Exceeding max 4 tickets per waitlist request is rejected
    bad_qty = client.post(
        f"/api/events/{event_id}/waitlist",
        headers=u1_headers,
        json={"preferred_section": "VIP", "ticket_quantity": 5},
    )
    assert bad_qty.status_code in (400, 422)

    # User1 joins VIP waitlist for 2 tickets
    join_vip = client.post(
        f"/api/events/{event_id}/waitlist",
        headers=u1_headers,
        json={"preferred_section": "VIP", "ticket_quantity": 2},
    )
    assert join_vip.status_code == 201, join_vip.text
    vip_entry = join_vip.json()
    assert vip_entry["status"] == "waiting"
    assert vip_entry["preferred_section"] == "VIP"
    assert vip_entry["ticket_quantity"] == 2
    assert "Jaipur Indie Sunset Live" in vip_entry["message"]

    # Duplicate active VIP entry by same user rejected
    dup_vip = client.post(
        f"/api/events/{event_id}/waitlist",
        headers=u1_headers,
        json={"preferred_section": "VIP", "ticket_quantity": 1},
    )
    assert dup_vip.status_code == 409

    # Joining "Any" section waitlist works and also blocks duplicate "Any"
    join_any = client.post(
        f"/api/events/{event_id}/waitlist",
        headers=u1_headers,
        json={"preferred_section": "Any", "ticket_quantity": 2},
    )
    assert join_any.status_code == 201
    assert join_any.json()["preferred_section"] == "Any"

    dup_any = client.post(
        f"/api/events/{event_id}/waitlist",
        headers=u1_headers,
        json={"preferred_section": "Any", "ticket_quantity": 1},
    )
    assert dup_any.status_code == 409

    # GET /api/waitlist/me returns user1's entries
    my_list = client.get("/api/waitlist/me", headers=u1_headers)
    assert my_list.status_code == 200
    assert len(my_list.json()) == 2

    # GET /api/waitlist/{entry_id} enforces ownership
    own_get = client.get(f"/api/waitlist/{vip_entry['id']}", headers=u1_headers)
    assert own_get.status_code == 200
    other_get = client.get(f"/api/waitlist/{vip_entry['id']}", headers=u2_headers)
    assert other_get.status_code == 403

    # User2 cannot cancel User1's waitlist entry
    other_del = client.delete(
        f"/api/waitlist/{vip_entry['id']}", headers=u2_headers
    )
    assert other_del.status_code == 403

    # User1 cancels VIP entry, then can re-join VIP cleanly
    own_del = client.delete(
        f"/api/waitlist/{vip_entry['id']}", headers=u1_headers
    )
    assert own_del.status_code == 200
    assert own_del.json()["status"] == "cancelled"

    rejoin_vip = client.post(
        f"/api/events/{event_id}/waitlist",
        headers=u1_headers,
        json={"preferred_section": "VIP", "ticket_quantity": 1},
    )
    assert rejoin_vip.status_code == 201


def test_sold_out_event_fifo_processing_no_oversell_and_no_auto_booking(
    client, admin_headers, user_token_factory, db_session
):
    event, seats = _create_waitlist_event(client, admin_headers)
    event_id = event["id"]

    vip_seats = [s for s in seats if s["zone_type"] == "VIP"]
    non_vip_seats = [s for s in seats if s["zone_type"] != "VIP"]

    # Sell out the entire event across bookings so cancellation of 2 VIP seats is exact
    holder_a = user_token_factory("holdera@example.com")
    holder_b = user_token_factory("holderb@example.com")
    holder_c = user_token_factory("holderc@example.com")

    assert (
        client.post(
            f"/api/events/{event_id}/book",
            headers=holder_a,
            json={"seat_ids": [s["id"] for s in non_vip_seats]},
        ).status_code
        == 201
    )
    vip_pair = vip_seats[:2]
    vip_rest = vip_seats[2:]
    assert (
        client.post(
            f"/api/events/{event_id}/book",
            headers=holder_b,
            json={"seat_ids": [s["id"] for s in vip_pair]},
        ).status_code
        == 201
    )
    if vip_rest:
        assert (
            client.post(
                f"/api/events/{event_id}/book",
                headers=holder_c,
                json={"seat_ids": [s["id"] for s in vip_rest]},
            ).status_code
            == 201
        )

    # Confirm event is sold out (0 available seats)
    assert client.get(f"/api/events/{event_id}").json()["available_seats"] == 0

    # Users join sold-out waitlist in FIFO order:
    # u1: VIP x2 (cancelled before processing -> must be skipped)
    # u2: General x2 (wrong section when only VIP opens -> remains waiting)
    # u3: VIP x1 (eligible #1)
    # u4: VIP x1 (eligible #2)
    # u5: VIP x1 (eligible #3, but only 2 VIP seats open -> must NOT oversell!)
    u1 = user_token_factory("fifo1@example.com")
    u2 = user_token_factory("fifo2@example.com")
    u3 = user_token_factory("fifo3@example.com")
    u4 = user_token_factory("fifo4@example.com")
    u5 = user_token_factory("fifo5@example.com")

    e1 = client.post(
        f"/api/events/{event_id}/waitlist",
        headers=u1,
        json={"preferred_section": "VIP", "ticket_quantity": 2},
    ).json()
    e2 = client.post(
        f"/api/events/{event_id}/waitlist",
        headers=u2,
        json={"preferred_section": "General", "ticket_quantity": 2},
    ).json()
    e3 = client.post(
        f"/api/events/{event_id}/waitlist",
        headers=u3,
        json={"preferred_section": "VIP", "ticket_quantity": 1},
    ).json()
    e4 = client.post(
        f"/api/events/{event_id}/waitlist",
        headers=u4,
        json={"preferred_section": "VIP", "ticket_quantity": 1},
    ).json()
    e5 = client.post(
        f"/api/events/{event_id}/waitlist",
        headers=u5,
        json={"preferred_section": "VIP", "ticket_quantity": 1},
    ).json()

    # Non-admin cannot manually trigger waitlist processing
    assert (
        client.post(
            f"/api/admin/events/{event_id}/waitlist/process",
            headers=u3,
        ).status_code
        == 403
    )

    # Cancel u1 so cancelled entry must be skipped cleanly
    assert client.delete(f"/api/waitlist/{e1['id']}", headers=u1).status_code == 200

    # holder_b cancels booking of 2 VIP seats -> automatic FIFO waitlist trigger!
    b_bookings = client.get("/api/bookings/me", headers=holder_b).json()
    cancel_resp = client.post(
        f"/api/bookings/{b_bookings[0]['id']}/cancel",
        headers=holder_b,
    )
    assert cancel_resp.status_code == 200

    assert client.get(f"/api/waitlist/{e1['id']}", headers=u1).json()["status"] == "cancelled"
    assert client.get(f"/api/waitlist/{e2['id']}", headers=u2).json()["status"] == "waiting"

    e3_after = client.get(f"/api/waitlist/{e3['id']}", headers=u3).json()
    e4_after = client.get(f"/api/waitlist/{e4['id']}", headers=u4).json()
    e5_after = client.get(f"/api/waitlist/{e5['id']}", headers=u5).json()

    assert e3_after["status"] == "notified"
    assert e3_after["expires_at"] is not None
    assert e4_after["status"] == "notified"
    # Only 2 VIP seats opened -> u5 MUST remain waiting (no oversell!)
    assert e5_after["status"] == "waiting"

    # In-app notifications created for u3 & u4; u1 received none
    n1 = client.get("/api/notifications/me", headers=u1).json()
    n3 = client.get("/api/notifications/me", headers=u3).json()
    assert len(n1) == 0
    assert len(n3) == 1
    assert n3[0]["is_read"] is False

    # Mark notification read
    mark = client.patch(f"/api/notifications/{n3[0]['id']}/read", headers=u3)
    assert mark.status_code == 200
    assert mark.json()["is_read"] is True

    # Crucial rule: Waitlist notification MUST NOT silently auto-create a booking
    assert client.get("/api/bookings/me", headers=u3).json() == []
    assert client.get("/api/bookings/me", headers=u4).json() == []

    # When u3 explicitly books 1 freed VIP seat, their waitlist entry becomes 'fulfilled'
    u3_book = client.post(
        f"/api/events/{event_id}/book",
        headers=u3,
        json={"seat_ids": [vip_pair[0]["id"]]},
    )
    assert u3_book.status_code == 201
    assert client.get(f"/api/waitlist/{e3['id']}", headers=u3).json()["status"] == "fulfilled"

    # Simulate u4's 15-minute notification window expiring without booking
    db_entry4 = db_session.scalar(
        select(WaitlistEntry).where(WaitlistEntry.id == uuid.UUID(e4["id"]))
    )
    assert db_entry4 is not None
    db_entry4.expires_at = datetime.now(UTC) - timedelta(minutes=1)
    db_session.commit()

    # Admin processing (or scheduled cleanup) expires u4 and immediately promotes u5!
    proc = client.post(
        f"/api/admin/events/{event_id}/waitlist/process",
        headers=admin_headers,
    )
    assert proc.status_code == 200
    assert client.get(f"/api/waitlist/{e4['id']}", headers=u4).json()["status"] == "expired"
    assert client.get(f"/api/waitlist/{e5['id']}", headers=u5).json()["status"] == "notified"


def test_lock_release_and_seat_addition_trigger_waitlist_fifo(
    client, admin_headers, user_token_factory
):
    event, seats = _create_waitlist_event(client, admin_headers)
    event_id = event["id"]

    all_but_one = [s["id"] for s in seats[:-1]]
    last_seat = seats[-1]

    blocker = user_token_factory("blocker@example.com")
    assert (
        client.post(
            f"/api/events/{event_id}/book",
            headers=blocker,
            json={"seat_ids": all_but_one},
        ).status_code
        == 201
    )

    # Hold the very last seat with a lock so 0 unlocked seats remain
    locker = user_token_factory("locker@example.com")
    lock_resp = client.post(
        f"/api/events/{event_id}/seat-locks",
        headers=locker,
        json={"seat_ids": [last_seat["id"]]},
    )
    assert lock_resp.status_code == 201
    lock_id = lock_resp.json()["lock_id"]

    waiter_any = user_token_factory("waiterany@example.com")
    entry = client.post(
        f"/api/events/{event_id}/waitlist",
        headers=waiter_any,
        json={"preferred_section": "Any", "ticket_quantity": 1},
    ).json()
    assert entry["status"] == "waiting"

    # Releasing the lock frees last_seat -> triggers FIFO notification!
    rel = client.delete(f"/api/seat-locks/{lock_id}", headers=locker)
    assert rel.status_code == 200
    assert (
        client.get(f"/api/waitlist/{entry['id']}", headers=waiter_any).json()["status"]
        == "notified"
    )

    # Admin adds seats -> triggers FIFO processing for another waiter
    waiter2 = user_token_factory("waiter2@example.com")
    entry2 = client.post(
        f"/api/events/{event_id}/waitlist",
        headers=waiter2,
        json={"preferred_section": "Any", "ticket_quantity": 2},
    ).json()
    add_resp = client.post(
        f"/api/events/{event_id}/add-seats",
        headers=admin_headers,
        json={"seats": 2},
    )
    assert add_resp.status_code == 200
    assert (
        client.get(f"/api/waitlist/{entry2['id']}", headers=waiter2).json()["status"]
        == "notified"
    )


def test_scheduled_expiry_cleanup_cycle_releases_expired_lock_and_notifies_waitlist(
    client, admin_headers, user_token_factory, db_session
):
    from app.models.seat_lock import SeatLock
    from app.services import waitlist_service

    event, seats = _create_waitlist_event(client, admin_headers)
    event_id = event["id"]

    # Fill all but 1 seat with booking, hold the final seat with an expiring lock
    blocker = user_token_factory("clean_blocker@example.com")
    assert (
        client.post(
            f"/api/events/{event_id}/book",
            headers=blocker,
            json={"seat_ids": [s["id"] for s in seats[:-1]]},
        ).status_code
        == 201
    )

    locker = user_token_factory("clean_locker@example.com")
    lock_resp = client.post(
        f"/api/events/{event_id}/seat-locks",
        headers=locker,
        json={"seat_ids": [seats[-1]["id"]]},
    )
    assert lock_resp.status_code == 201
    lock_group_id = uuid.UUID(lock_resp.json()["lock_id"])

    waiter = user_token_factory("clean_waiter@example.com")
    entry = client.post(
        f"/api/events/{event_id}/waitlist",
        headers=waiter,
        json={"preferred_section": "Any", "ticket_quantity": 1},
    ).json()
    assert entry["status"] == "waiting"

    # Age the lock past expiry
    lock_row = db_session.scalar(
        select(SeatLock).where(SeatLock.lock_group_id == lock_group_id)
    )
    assert lock_row is not None
    lock_row.expires_at = datetime.now(UTC) - timedelta(seconds=5)
    db_session.commit()

    # Background cleanup worker step expires the lock & runs waitlist FIFO
    waitlist_service.run_expiry_cleanup_cycle(db_session)

    updated = client.get(f"/api/waitlist/{entry['id']}", headers=waiter).json()
    assert updated["status"] == "notified"
    assert (
        client.get("/api/notifications/me", headers=waiter).json()[0]["type"]
        == "waitlist_available"
    )
