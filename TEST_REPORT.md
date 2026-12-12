# Evently — Automated Test & Verification Report

**Date:** 2026-12-12  
**Database Engine:** PostgreSQL 17 (`evently_test` isolated from development `evently`)  
**Backend Suite:** `pytest` (Python 3.12.13, FastAPI, SQLAlchemy 2.1, Alembic 1.20)  
**Frontend Suite:** `vitest` + React Testing Library (`jsdom`) + `tsc -b && vite build`

---

## Summary

| Layer | Command | Result | Duration | Notes |
|---|---|---|---|---|
| Backend integration & unit tests | `cd backend && .venv/bin/pytest` | **51 passed, 0 failed** | 6.14s | Executed against live PostgreSQL 17 `evently_test` at Alembic revision `e620c6a3a971`; includes 5-thread/8-thread/6-thread barrier concurrency tests; `503` health test mocks DB failure and S3 adapter test verifies missing-config `ValueError` |
| Frontend component & unit tests | `cd frontend && npm run test` | **26 passed, 0 failed** (11 files) | 2.98s | Service/API modules mocked per `FRONTEND_SCHEMA.md`; includes seat-lock timer/expiry/hold tests and Smart Waitlist + Notifications dashboard tests |
| Frontend production build | `cd frontend && npm run build` | **Passed** | 1.74s | `tsc -b` strict TypeScript check + Vite bundle (Dark Neon UI + Framer Motion + Three.js) |
| Live Chrome E2E (Pre-redesign functional baseline) | Chrome DevTools E2E on `http://localhost:5173` | **All core + expansion flows passed** | — | Verified category filtering, zone availability, 2D/3D seat selection, QR ticket & mobile layout prior to Dark Neon UI redesign; live API health (`http://127.0.0.1:8000/api/health` -> `connected`) and Vite (`http://localhost:5173` -> `200`) verified on latest code |

---

## Backend Test Coverage (`51 tests` in `backend/tests/`)

### Health, Configuration & Security (`test_health.py` — 7 tests)
- `test_settings_loads_expected_defaults`: verifies `.env` settings & multi-origin CORS parsing.
- `test_check_database_connection_returns_true_on_select_1`: verifies SQLAlchemy `SELECT 1` probe.
- `test_check_database_connection_returns_false_on_sqlalchemy_error`: verifies graceful failure handling.
- `test_health_returns_200_when_database_is_reachable`: verifies `GET /api/health` HTTP `200`.
- `test_health_returns_503_without_leaking_secrets_when_db_unreachable`: verifies `503` without DB credentials.
- `test_live_postgresql_connection_and_health_endpoint`: verifies live PostgreSQL 17 `evently_test` connection.
- `test_unhandled_exception_does_not_leak_stack_trace_or_secrets`: verifies HTTP `500` JSON omits stack traces/secrets.

### Database Models & Constraints (`test_models.py` — 3 tests)
- `test_create_user_and_enforce_unique_email_and_role_constraint`: verifies UUID PK, `timestamptz`, unique email, and `role IN ('user', 'admin')`.
- `test_create_event_and_enforce_unique_code_and_non_negative_constraints`: verifies `Numeric(10, 2)` precision, unique `event_code`, non-negative `ticket_price` and `available_seats`.
- `test_booking_constraints_and_event_delete_restricted_when_booking_exists`: verifies positive `tickets >= 1`, `status` check constraint, and `ON DELETE RESTRICT`.

### Authentication, RBAC & Admin CLI Seeding (`test_auth.py` — 10 tests)
- Registration password hashing & ignoring client-supplied `role: "admin"`.
- Case-insensitive duplicate email rejection (`409 Conflict`).
- Validation errors (`422`) on short passwords / invalid email formats.
- Login success (`200`) and `GET /api/auth/me` verification.
- Identical `401` response for missing email vs wrong password.
- Missing, malformed, and expired JWT tokens return `401 Unauthorized`.
- Admin seed CLI (`app.seed_admin`) creates admin idempotently, rejects missing config, refuses to promote existing standard users, and returns proper CLI exit codes (`0`/`1`).
- `GET /api/admin/dashboard` rejects anonymous (`401`) and standard user (`403`), allows seeded admin (`200`).

### Event Discovery, Search & Admin Event Management (`test_events.py` — 6 tests)
- Non-admin users & anonymous visitors rejected (`401`/`403`) across create, update, delete, add-seats, and admin list endpoints.
- Case-insensitive duplicate `event_code` rejected (`409`).
- `GET /api/events` excludes past events and sorts ascending by `starts_at`; `GET /api/events/{id}` returns details (`200`) or `404`.
- `GET /api/events/search` filters accurately by `name`, `venue`, `category`, `start_date`/`end_date`, and `min_price`/`max_price`.
- `PUT /api/events/{id}` updates metadata; `POST /api/events/{id}/add-seats` adds integer seats and rejects `0`, negative, float, and boolean values (`422`).
- `DELETE /api/events/{id}` deletes unbooked events (`204`) and blocks deletion (`409`) whenever any booking (confirmed or cancelled) exists.

### Bookings, Cancellation & PostgreSQL Concurrency (`test_bookings.py` — 7 tests)
- Valid booking decrements seats, snapshots `unit_price_at_booking` and `total_price`, and updates admin dashboard metrics.
- Zero, negative, float, string, boolean, excessive-seat, and past-event bookings fail (`422`/`400`) without altering seat inventory.
- Stored `unit_price_at_booking` and `total_price` remain immutable when admin updates event `ticket_price`.
- `GET /api/bookings/me`, `GET /api/bookings/{id}`, and `POST /api/bookings/{id}/cancel` enforce booking ownership (`403`).
- Cancellation after event start fails (`400`); valid cancellation restores seats once (`200`) and rejects double cancellation (`409`).
- **8-thread barrier concurrency test** (`ThreadPoolExecutor` + `threading.Barrier(8)`) against live PostgreSQL `evently_test` (`SELECT ... FOR UPDATE`): 3 succeed, 5 rejected, `available_seats == 0`.
- **5-thread double-cancellation concurrency test** (`threading.Barrier(5)`): 1 succeeds, 4 fail with `409 Conflict`, seats restored exactly once, audit history contains `['cancelled', 'created']`.

### Poster Upload & Storage Adapter (`test_poster_upload.py` — 4 tests)
- Admin authorization enforcement (`401`/`403`).
- Magic-byte signature validation (`400`) and 5 MB max file limit (`413`).
- Local storage saves file, updates `event.poster_url`, and serves uploaded image via `/uploads/...`.
- `S3StorageAdapter` validates required S3 environment variables.

### Venue Hierarchy, Interactive Seat Selection & Double-Booking Prevention (`test_seating_models.py`, `test_seat_booking.py` — 5 tests)
- `test_seating_hierarchy_and_active_booking_seat_partial_unique_index`: verifies `venues → seating_sections → seats → event_seats → booking_seats` relational constraints and partial unique index `uq_active_booking_seat` (`WHERE is_active = true`).
- `test_venues_seeded_and_expanded_categories_search`: verifies default venues (`Grand Concert Arena`, `Intimate Comedy Club`) and filtering by `Live Concerts` & `Stand-up Comedy`.
- `test_seat_map_pricing_zones_booking_qr_and_rebooking_after_cancel`: verifies VIP/Premium/General zone pricing, exact `Decimal` total calculation from backend prices, QR payload generation, cancellation releasing seats cleanly, and subsequent re-booking by another user.
- **Multi-threaded seat contention & deadlock prevention** (`test_concurrent_users_cannot_book_same_seat_and_opposite_order_no_deadlock`): verifies 6 simultaneous threads competing for the same seat produce exactly 1 confirmed booking and 5 `409 Conflict` errors, and two concurrent requests reserving `[seatA, seatB]` and `[seatB, seatA]` resolve deterministically without PostgreSQL deadlock.
- `test_add_seats_on_mapped_event_creates_real_event_seats`: verifies adding seats to a mapped event provisions corresponding `event_seats` rows.

### Seat View Preview (`test_seat_preview.py` — 1 test)
- `test_seat_preview_returns_metadata_and_handles_invalid_or_cross_event_seats`: verifies `GET /api/events/{event_id}/seats/{seat_id}/preview` returns `stage_distance`, `view_angle`, section, row, seat number, and INR price, handles `null` metadata gracefully, and rejects invalid or cross-event seats (`404`).

### Temporary 5-Minute Seat Locks (`test_seat_locks.py` — 4 tests)
- `test_user_can_lock_and_release_seats_and_conflicts_with_other_users`: verifies acquiring a lock (`POST /api/events/{id}/seat-locks`), privacy-safe lock availability polling (`/seats/availability`), conflict blocking (`409`) against other users, ownership checks on `DELETE /api/seat-locks/{lock_id}`, and lock release freeing seats.
- `test_booked_seats_cannot_be_locked_and_expired_locks_cannot_book`: rejects locking booked seats, expires locks past `expires_at`, rejects checkout using expired locks (`409`), and allows subsequent users to lock timed-out seats.
- `test_concurrent_seat_lock_requests_allow_only_one_holder`: 5-thread `threading.Barrier` test against live PostgreSQL (`uq_active_seat_lock` + `SELECT ... FOR UPDATE`) proving only 1 user acquires a contested seat lock while 4 fail cleanly with `409 Conflict`.
- `test_lock_replacement_and_failed_booking_rollback_preserves_inventory`: verifies replacing a user's lock selection, atomic conversion on valid checkout (`status='converted'`), and clean rollback if a booking transaction fails.

### Smart Waitlist, FIFO Processing & In-App Notifications (`test_waitlist.py` — 4 tests)
- `test_waitlist_join_duplicate_rejection_validation_and_cancel`: enforces max 4 tickets per request, duplicate active rejection (`409 Conflict`) for both named sections and `Any`, ownership guards (`403`), and clean re-join after cancellation.
- `test_sold_out_event_fifo_processing_no_oversell_and_no_auto_booking`: verifies FIFO ordering (`created_at ASC`), cancelled entry skipping, section matching, zero-oversell cap across partial openings, in-app `notifications` creation + mark-read, non-auto-booking guarantee (`GET /api/bookings/me == []`), booking fulfillment (`fulfilled`), and 15-minute expiry promoting the next waiting user.
- `test_lock_release_and_seat_addition_trigger_waitlist_fifo`: verifies releasing a seat lock or adding event seats automatically triggers FIFO waitlist notifications.
- `test_scheduled_expiry_cleanup_cycle_releases_expired_lock_and_notifies_waitlist`: verifies `run_expiry_cleanup_cycle` expires overdue seat locks and notifies the next waiting waitlist user.

---

## Frontend Test Coverage (`26 tests` across 11 files in `frontend/tests/`)

- `tests/App.test.tsx` (1): Renders Evently shell and hero headline.
- `tests/format.test.ts` (1): INR (`₹`) formatting (`₹999.00`, `₹1,998.50`, `₹0.00`).
- `tests/api.test.ts` (3): Attaches Bearer token & JSON content type, skips JSON content-type for `FormData`, normalizes JSON error payloads into `ApiError`.
- `tests/HomePage.test.tsx` (2): Renders upcoming event cards with `₹` pricing and seat counts, triggers `searchEvents` filters, and renders API error states.
- `tests/EventDetailsPage.test.tsx` (2): Disables booking button for sold-out and started events.
- `tests/AuthAndRoutes.test.tsx` (3): Redirects unauthenticated checkout visits to `/login` and returns after login; blocks standard users on `/admin`; navigates cleanly to `/` when logging out from `/my-bookings`.
- `tests/CheckoutAndBookings.test.tsx` (2): Validates quantity bounds before submit, renders simulated checkout notice and confirmed Booking ID, confirms cancellation via dialog, and handles cancel API errors.
- `tests/AdminDashboard.test.tsx` (3): Renders admin metrics (`Total Events`, `Total Bookings`, `Available Seats`), adds seats, displays `409` delete conflict errors, creates new events, and uploads event posters via `FormData`.
- `tests/SeatSelection.test.tsx` (3): Verifies `Live Concerts` and `Stand-up Comedy` category filter pills, 2D SVG seat select/deselect with hover inspector and automatic INR total recalculation, 2D/3D view toggle, seat-level booking payload `{ seatIds }` and QR ticket display, zone availability progress bar on `EventDetailsPage`, and the `My Bookings` Digital Ticket QR modal.
- `tests/ModernizationFeatures.test.tsx` (3): Verifies Dark Neon separate `Live Concerts` & `Stand-up Comedy` sections, Featured Spotlight banner, curated event posters, Wishlist toggle + filter, smart `For You` recommendations, Event Countdown blocks, Waitlist alert signup + Header Bell notifications popover, `2 Together` Group Booking adjacent seat selection, Stage Sightline Preview, and `Download QR` export.
- `tests/AdvancedBookingFeatures.test.tsx` (3): Verifies acquiring 5-minute seat locks on click, disabling seats locked by another user, manual lock release (`Release Hold`), passing `lockId` into `bookTickets`, live `SeatLockTimer` countdown expiry alert + selection clear, and authenticated Smart Waitlist joining (`VIP`/`Any`, qty 1–4), Header Bell notification read toggling, and `My Waitlist & Priority Alerts` cancellation cleanly.

---

## Live Browser E2E Verification (`2026-12-11`)

1. **Homepage Categories (`1440×900`):** Verified `Live Concerts` & `Stand-up Comedy` filter pills, stand-up poster placeholders (`docs/screenshots/home-desktop.png`), and clean filtering via `/api/events/search`.
2. **Event Details & Availability Indicator:** Verified `Seats available` progress bar (`82 / 82 seats left`) and zone pricing badges (`VIP ₹1,999.00`, `Premium ₹1,499.00`, `General ₹999.00`) (`docs/screenshots/event-details.png`).
3. **2D SVG & 3D Three.js Seat Selection:** Hovered seats to inspect label/section/price, selected `VIP-A1` + `GEN-F1` (`₹2,998.00`) in 2D SVG (`docs/screenshots/seat-map-2d.png`), toggled into interactive 3D WebGL scene (`docs/screenshots/seat-map-3d.png`) and tested zoom/reset controls, and verified selection persistence back in 2D.
4. **Booking Confirmation & QR Digital Ticket:** Confirmed booking (`5bbdf4d2-92be-4ff2-b1b2-78ce608af350`), rendered QR code (`docs/screenshots/booking-confirmation.png`), and verified `My Bookings` QR ticket modal (`docs/screenshots/my-bookings.png`, `docs/screenshots/my-bookings-qr-modal.png`).
5. **Mobile Seat Selection (`390×844`):** Verified responsive 2D seat map with stage clearance, zoom controls, newly booked seats marked unavailable (`80 / 82 seats left`), and zero console/network errors (`docs/screenshots/seat-map-mobile.png`).
