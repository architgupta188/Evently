# Evently — Backend Architecture and API Schema

## 1. Stack and architecture

- Python + FastAPI
- PostgreSQL
- SQLAlchemy 2.x ORM
- Alembic migrations
- Pydantic request/response schemas
- JWT authentication
- Password hashing with a suitable password-hashing library
- Pytest + HTTPX for tests

**ORM compatibility decision:** The selected backend is Python/FastAPI. Drizzle ORM is a TypeScript/JavaScript ORM and is not the right ORM for this backend. Use SQLAlchemy with PostgreSQL. Do not try to combine FastAPI with Drizzle.

Keep the request flow understandable:

`Router → Service → SQLAlchemy model/database`

Use repositories only if they simplify the code; avoid unnecessary abstraction.

## 2. API endpoints

### Authentication

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| POST | `/api/auth/register` | Public | Register user |
| POST | `/api/auth/login` | Public | Login and issue token |

### Events & Venues

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| GET | `/api/venues` | Public | List venue seating templates & sections |
| GET | `/api/events` | Public | List upcoming events |
| GET | `/api/events/search` | Public | Search/filter events |
| GET | `/api/events/{id}` | Public | Get single event details |
| GET | `/api/events/{id}/seats` | Public | Get stage, zones, coordinates, prices & availability |
| POST | `/api/events` | Admin | Create event (and provision venue seats if linked) |
| PUT | `/api/events/{id}` | Admin | Update event |
| DELETE | `/api/events/{id}` | Admin | Delete eligible event |
| POST | `/api/events/{id}/add-seats` | Admin | Add seats |
| POST | `/api/events/{id}/poster` | Admin | Upload event poster image |

Search query parameters:
- `name`
- `venue`
- `category`
- `start_date`
- `end_date`
- `min_price`
- `max_price`

Support pagination if practical, without changing the required endpoint contract.

### Bookings

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| POST | `/api/events/{id}/book` | User | Book tickets |
| GET | `/api/bookings/me` | User | List own bookings |
| POST | `/api/bookings/{id}/cancel` | Booking owner | Cancel booking |

### Admin dashboard

Add a protected endpoint such as `GET /api/admin/dashboard` returning:
- `total_events`
- `total_bookings`
- `available_seats`

### Poster upload

Add an admin-only endpoint such as `POST /api/events/{id}/poster`. Accept multipart form data, validate file type and size, store via a configurable storage adapter, and save the resulting URL/reference on the event. Production storage must not depend on ephemeral local disk.

## 3. Request and response examples

### Create event

`POST /api/events`

```json
{
  "event_code": "CONCERT-001",
  "name": "Live Music Night",
  "venue": "Jaipur Arena",
  "category": "Concert",
  "starts_at": "2027-01-20T18:30:00+05:30",
  "ticket_price": 999.00,
  "available_seats": 250,
  "description": "An evening of live music."
}
```

### Book tickets

`POST /api/events/{id}/book`

Supports either explicit interactive seat IDs or quantity-based booking:

```json
{
  "seat_ids": ["seat-uuid-1", "seat-uuid-2"]
}
```

Or legacy quantity-only booking:

```json
{
  "tickets": 2
}
```

The server locks the target `event_seats` (and `events`) rows inside a PostgreSQL transaction, verifies availability, calculates the total strictly from authoritative DB seat prices, and stores per-seat price snapshots in `booking_seats`.

### Booking response

```json
{
  "id": "booking-id",
  "event_id": "event-id",
  "tickets": 2,
  "unit_price_at_booking": 999.00,
  "total_price": 1998.00,
  "status": "confirmed",
  "booked_at": "2027-01-01T10:00:00Z"
}
```

### Add seats

`POST /api/events/{id}/add-seats`

```json
{
  "seats": 50
}
```

## 4. Database schema

### users
- `id`: UUID primary key
- `name`: string, required
- `email`: string, unique, required
- `password_hash`: string, required
- `role`: enum/string (`user`, `admin`)
- `created_at`: timestamp

### events
- `id`: UUID primary key
- `event_code`: string, unique, required
- `name`: string, required
- `venue`: string, required
- `venue_id`: nullable foreign key to `venues.id`
- `category`: string, required (`Live Concerts`, `Stand-up Comedy`, extensible)
- `starts_at`: timezone-aware timestamp, required
- `ticket_price`: numeric/decimal, non-negative
- `available_seats`: integer, non-negative
- `poster_url`: nullable string
- `description`: nullable text
- `created_at`, `updated_at`: timestamps

### venues
- `id`: UUID primary key
- `name`: string, unique, required
- `city`: nullable string
- `stage_label`: string, required
- `layout_type`: string (`arena`, `comedy_club`, extensible)
- `created_at`: timezone-aware timestamp

### seating_sections
- `id`: UUID primary key
- `venue_id`: foreign key to `venues.id`
- `name`: string, required (e.g. `VIP`, `Premium`, `General`)
- `zone_type`: string, required (`VIP`, `Premium`, `General`)
- `price_multiplier`: numeric/decimal, positive
- `color_hex`: string
- `display_order`: integer

### seats
- `id`: UUID primary key
- `section_id`: foreign key to `seating_sections.id`
- `row_label`: string, required
- `seat_number`: integer, required
- `label`: string, required (e.g. `VIP-A1`)
- `pos_x`, `pos_y`, `pos_z`: numeric/float layout coordinates for 2D/3D rendering

### event_seats
- `id`: UUID primary key
- `event_id`: foreign key to `events.id`
- `seat_id`: foreign key to `seats.id`
- `price`: numeric/decimal, non-negative
- `status`: `available` or `booked`
- Unique constraint on `(event_id, seat_id)`

### booking_seats
- `id`: UUID primary key
- `booking_id`: foreign key to `bookings.id`
- `event_seat_id`: foreign key to `event_seats.id`
- `seat_price_at_booking`: numeric/decimal, non-negative
- `is_active`: boolean (partial unique index on `(event_seat_id) WHERE is_active = true`)

### bookings
- `id`: UUID primary key
- `user_id`: foreign key to users
- `event_id`: foreign key to events
- `tickets`: positive integer
- `unit_price_at_booking`: numeric/decimal
- `total_price`: numeric/decimal
- `booked_at`: timestamp
- `status`: `confirmed` or `cancelled`

### booking_history (recommended)
- `id`: UUID primary key
- `booking_id`: foreign key to bookings
- `action`: e.g. `created`, `cancelled`
- `created_at`: timestamp

The assessment requires booking records and statuses. `booking_history` is a recommended audit table, not a mandatory assessment table.

## 5. Business logic requirements

Implement and test these rules in the service layer:

1. Reject duplicate event codes.
2. Ticket quantity must be an integer greater than or equal to 1.
3. Reject requests exceeding available seats.
4. Reject booking when the event start time is in the past.
5. Store the booking's unit price and total at booking time.
6. Only the booking owner can cancel.
7. Cancellation is permitted only before event start.
8. A cancelled booking cannot be cancelled again.
9. Restore the ticket quantity to event inventory exactly once.
10. Only admins can manage events and add seats.

### Concurrency protection

Booking must be atomic:
- Start a database transaction.
- Lock the event row (`SELECT ... FOR UPDATE`) or use a safe conditional inventory update.
- Re-check event time and available seats inside the transaction.
- Create the booking and decrement seats in the same transaction.
- Commit only if all operations succeed; otherwise roll back.

Cancellation must similarly update booking status and restore seats in one transaction. Ensure only one concurrent cancellation can succeed.

Use database constraints as an additional safeguard where appropriate.

## 6. Suggested backend folder structure

```text
backend/
  app/
    main.py
    database.py
    dependencies.py
    models/
      user.py
      event.py
      booking.py
    schemas/
      auth.py
      event.py
      booking.py
    routes/
      auth.py
      events.py
      bookings.py
      admin.py
    services/
      auth_service.py
      event_service.py
      booking_service.py
    core/
      config.py
      security.py
  alembic/
  tests/
    conftest.py
    test_auth.py
    test_events.py
    test_bookings.py
    test_admin.py
  requirements.txt
  alembic.ini
  .env.example
```

## 7. Error handling

Return consistent JSON errors. Suggested status codes:
- `400`: invalid request/business rule.
- `401`: missing or invalid authentication.
- `403`: authenticated but not authorized.
- `404`: event or booking not found.
- `409`: duplicate event code or conflicting booking state.
- `422`: request validation error.

Do not leak stack traces or secrets.

## 8. TDD test checklist

Write tests before implementation. Include:
- Register and login success/failure.
- Duplicate email rejection.
- Admin-only event create/update/delete/add-seats.
- Duplicate event code rejection.
- Event search filters.
- Valid booking decrements seats.
- Zero, negative, non-integer and excessive quantities rejected.
- Past event booking rejected.
- Failed booking leaves seats unchanged.
- Stored booking price remains unchanged after event price changes.
- User cannot cancel another user's booking.
- Cancellation after event start rejected.
- Double cancellation rejected.
- Successful cancellation restores seats exactly once.
- Concurrent booking attempts cannot oversell the event.

Use a separate test database and clean it between tests. Include integration tests against PostgreSQL where transaction/locking behavior matters; SQLite tests alone do not prove PostgreSQL concurrency behavior.
