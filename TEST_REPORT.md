# Evently — Automated Test & Verification Report

**Date:** 2026-12-11  
**Database Engine:** PostgreSQL 17 (`evently_test` isolated from development `evently`)  
**Backend Suite:** `pytest` (Python 3.12.13, FastAPI, SQLAlchemy 2.1, Alembic 1.20)  
**Frontend Suite:** `vitest` + React Testing Library (`jsdom`) + `tsc -b && vite build`

---

## Summary

| Layer | Command | Result | Duration | Notes |
|---|---|---|---|---|
| Backend integration & unit tests | `cd backend && .venv/bin/pytest` | **37 passed, 0 failed** | 2.17s | Executed against live PostgreSQL 17 `evently_test` with Alembic migration `3a945af6621c` applied; `503` health test mocks DB failure and S3 adapter test verifies missing-config `ValueError` |
| Frontend component & unit tests | `cd frontend && npm run test` | **17 passed, 0 failed** (8 files) | 1.70s | Service/API modules mocked per `FRONTEND_SCHEMA.md` |
| Frontend production build | `cd frontend && npm run build` | **Passed** | 769ms | `tsc -b` strict TypeScript check + Vite bundle |
| Live Chrome E2E & screenshots | Chrome DevTools E2E on `http://localhost:5173` | **6/6 flows passed** | — | Verified discovery/search, details, auth redirect, registration, simulated checkout, booking cancellation, dark `/admin` dashboard, and `390×844` mobile layout against live FastAPI + PostgreSQL 17 |

---

## Backend Test Coverage (`37 tests` in `backend/tests/`)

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

---

## Frontend Test Coverage (`17 tests` across 8 files in `frontend/tests/`)

- `tests/App.test.tsx` (1): Renders Evently shell and hero headline.
- `tests/format.test.ts` (1): INR (`₹`) formatting (`₹999.00`, `₹1,998.50`, `₹0.00`).
- `tests/api.test.ts` (3): Attaches Bearer token & JSON content type, skips JSON content-type for `FormData`, normalizes JSON error payloads into `ApiError`.
- `tests/HomePage.test.tsx` (2): Renders upcoming event cards with `₹` pricing and seat counts, triggers `searchEvents` filters, and renders API error states.
- `tests/EventDetailsPage.test.tsx` (2): Disables booking button for sold-out and started events.
- `tests/AuthAndRoutes.test.tsx` (3): Redirects unauthenticated checkout visits to `/login` and returns after login; blocks standard users on `/admin`; navigates cleanly to `/` when logging out from `/my-bookings`.
- `tests/CheckoutAndBookings.test.tsx` (2): Validates quantity bounds before submit, renders simulated checkout notice and confirmed Booking ID, confirms cancellation via dialog, and handles cancel API errors.
- `tests/AdminDashboard.test.tsx` (3): Renders admin metrics (`Total Events`, `Total Bookings`, `Available Seats`), adds seats, displays `409` delete conflict errors, creates new events, and uploads event posters via `FormData`.

---

## Live Browser E2E Verification (`6/6` Flows Passed)

1. **Homepage Discovery & Search (`1440×900`):** Verified 4 seeded concerts rendered, `"Jaipur"` filter returned `1` match (`200`), and `Reset` restored all `4` (`docs/screenshots/home-desktop.png`).
2. **Event Details:** Verified venue, formatted date, `CONCERT-101` code, `₹999.00` pricing, and `180 seats left` badge (`docs/screenshots/event-details.png`).
3. **Registration & Simulated Checkout:** Verified `/login` redirect, account creation (`201`), explicit `"No real payment is taken"` notice, booking 2 tickets (`201`), and UUID Booking Reference ID display (`docs/screenshots/booking-confirmation.png`).
4. **My Bookings & Cancellation:** Verified confirmed booking listing (`docs/screenshots/my-bookings.png`) and cancellation confirmation modal restoring seats cleanly (`200`).
5. **Admin Dashboard:** Signed in as `admin@evently.local` and verified dark-themed `/admin` metrics and event table (`docs/screenshots/admin-dashboard.png`).
6. **Mobile Responsiveness (`390×844`):** Verified responsive layout with zero horizontal overflow (`docs/screenshots/home-mobile.png`).
