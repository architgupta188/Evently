# Evently — Full-Stack Event Ticket Booking System

Evently is a responsive live-concert and stand-up comedy discovery and interactive seat-booking web application built with **React + TypeScript + Tailwind CSS + Framer Motion** on the frontend and **FastAPI + SQLAlchemy 2.x + Alembic + PostgreSQL 17** on the backend.

## Architecture & Key Features

- **Backend (`Router → Service → SQLAlchemy → PostgreSQL`)**
  - **Authentication & RBAC:** Argon2 password hashing (`pwdlib`), HS256 JWT tokens (`PyJWT`), public user registration (`POST /api/auth/register` always assigns `user` role), shared login (`POST /api/auth/login`), and idempotent admin bootstrap CLI (`python -m app.seed_admin`).
  - **Events, Categories & Venues:** Upcoming event listing (`GET /api/events`), multi-criteria search (`GET /api/events/search` by name, venue, category across `Live Concerts`, `Stand-up Comedy`, and extensible categories, date range, and price range), venue template listing (`GET /api/venues`), event-specific interactive seat map (`GET /api/events/{id}/seats`), and admin-only event creation (with optional venue layout + zone price overrides), update, deletion, and seat additions.
  - **Seat-Level Transactional Concurrency & Cancellation:** Venue layouts organize `venues → seating_sections (VIP / Premium / General) → seats → event_seats → booking_seats`. PostgreSQL transactions lock selected `event_seats` in sorted ID order using `SELECT ... FOR UPDATE`, backed by partial unique index `uq_active_booking_seat` (`WHERE is_active = true`), preventing concurrent double-booking and lock-order deadlocks without relying on frontend state. Prices are stored in exact `Decimal` (`Numeric(10, 2)`), formatted in INR (`₹`), and snapshotted on each booked seat; cancellation frees booked seats once.
  - **Seat View Preview, 5-Minute Seat Locks & Smart Waitlist:** `GET /api/events/{id}/seats/{seat_id}/preview` returns seat stage-distance and view-angle metadata; selecting seats acquires a 5-minute PostgreSQL-enforced lock (`POST /api/events/{id}/seat-locks`, `uq_active_seat_lock`, `SEAT_LOCK_SECONDS=300`) converted atomically upon booking or expired cleanly by inline checks & the 30s background worker; sold-out events/sections accept FIFO waitlist requests (`POST /api/events/{id}/waitlist`, up to 4 tickets) with 15-minute in-app notification windows (`WAITLIST_NOTIFICATION_MINUTES=15`, `/api/notifications/me`) without auto-booking.
  - **Digital Ticket QR Payloads & Event Deletion Integrity:** Confirmed bookings return reserved seat details and deterministic verification payloads (`qr_payload`) alongside UUID Booking Reference IDs. Events with any confirmed or cancelled booking history cannot be deleted (`409 Conflict` + `ON DELETE RESTRICT`).
  - **Poster Storage Adapter:** Admin poster uploads (`POST /api/events/{id}/poster`) validate PNG/JPEG/WebP magic bytes and a 5 MB limit via a configurable `StorageAdapter` (`LocalStorageAdapter` for development; `S3StorageAdapter` for production object storage).
- **Frontend (React 19 + TypeScript + Vite + Tailwind CSS v4 + Framer Motion)**
  - **Warm Cream & Wine Editorial Theme:** Cream canvas (`#F5EDDD`), golden batter highlight surfaces (`#E8D1A7`), elevated card panels (`#FFF9EF`), cocoa ink (`#442D1C`), muted bronze secondary text (`#746347`), terracotta-wine primary CTAs (`#743014`), warm borders (`#D7C5A5`), and `Newsreader` editorial serif + `Plus Jakarta Sans` + `Inter` typography.
  - **Homepage Discovery & Personalization:** Concert & comedy hero with real live-performance photography (`frontend/public/posters/`), Featured Spotlight with live countdown, separate **Live Concerts** and **Stand-up Comedy** sections, trending indicators, wishlist heart toggles + filter, smart `For You` recommendations, and Framer Motion transitions & loading skeletons.
  - **Event Details, 2D Seat Map & Digital Tickets:** Large cover hero with live countdown (`Days/Hrs/Min/Sec`), `Add to Calendar` (`.ics` + Google Calendar), Smart Waitlist & priority notification alerts synced across the Header Bell and My Bookings Waitlist Dashboard, animated VIP / Premium / General tier availability cards, top-down **2D SVG** auditorium with **View from Seat** stage sightline preview modal, **SeatLockTimer** 5-minute hold countdown, **Group Booking** (`2 Together` / `4 Together` + share link), animated `Your selection` checkout summary, and downloadable **QR Digital Tickets**.
  - **Admin Experience:** Espresso cocoa sidebar (`#442D1C`) over warm cream workspace displaying `Total Events`, `Total Bookings`, and `Available Seats`, event management table, inline seat-addition dialog, create/edit forms with category presets and optional interactive seating layout + zone price overrides, and poster uploader.

---

## Project Structure

```text
.
├── .github/workflows/ci.yml   # GitHub Actions CI (Postgres 17 + Pytest + Vitest + Vite build)
├── backend/
│   ├── alembic/               # Alembic environment & schema migrations
│   ├── app/
│   │   ├── core/              # Config, security, exceptions, poster storage adapter
│   │   ├── models/            # SQLAlchemy User, Event, Venue/Seat, Booking models
│   │   ├── routes/            # Health, auth, venues, events, bookings, admin API routers
│   │   ├── schemas/           # Pydantic request/response schemas
│   │   ├── services/          # Business & transactional service layer
│   │   ├── seed_admin.py      # Admin bootstrap CLI (ADMIN_EMAIL / ADMIN_PASSWORD)
│   │   └── seed_sample.py     # Optional sample Live Concerts & Stand-up Comedy seeder
│   ├── tests/                 # Pytest integration & concurrency suite (PostgreSQL 17)
│   └── .env.example
├── frontend/
│   ├── src/                   # Components, layouts, pages, AuthContext, API services
│   ├── tests/                 # Vitest + React Testing Library test suite
│   ├── vercel.json            # SPA route fallback for Vercel deployments
│   └── .env.example
├── prompts/                   # Full, unedited AI chat exports (redacted)
├── render.yaml                # Render deployment blueprint (FastAPI + Managed Postgres)
└── TEST_REPORT.md             # Detailed automated test coverage report
```

---

## Local Development Setup

### Prerequisites
- Python **3.12+**
- Node.js **20+** (verified on v24.15.0)
- PostgreSQL **17** (`brew install postgresql@17 && brew services start postgresql@17`)

### 1. Create PostgreSQL Databases

```bash
psql -h localhost -d postgres -c "CREATE ROLE postgres WITH LOGIN SUPERUSER PASSWORD 'postgres';"
createdb -h localhost -O postgres evently
createdb -h localhost -O postgres evently_test
```

### 2. Backend Setup

```bash
cd backend
python3.12 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
# Edit backend/.env and set a strong JWT_SECRET_KEY (plus ADMIN_EMAIL / ADMIN_PASSWORD for seeding)

alembic upgrade head
ADMIN_EMAIL=admin@evently.local ADMIN_PASSWORD=ChangeMe123! python -m app.seed_admin
python -m app.seed_sample   # Optional: seeds sample Live Concerts & Stand-up Comedy events with 2D/3D seats

uvicorn app.main:app --reload --port 8000
```

Interactive Swagger docs in development: `http://localhost:8000/docs`

### 3. Frontend Setup

```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```

Application URL: `http://localhost:5173`

---

## Quality Checks & Testing

Run backend integration and concurrency tests against `evently_test`:

```bash
cd backend
.venv/bin/pytest
```

Run frontend component tests and production build verification:

```bash
cd frontend
npm run test
npm run build
```

See [TEST_REPORT.md](TEST_REPORT.md) for the complete breakdown of all 51 backend tests and 26 frontend tests.

---

## Screenshots & Live Verification

All user, seat-selection, QR ticket, and admin flows were verified end-to-end in Google Chrome against the local FastAPI + PostgreSQL 17 backend:

### Homepage Discovery & Availability (Desktop)
| Homepage (`Live Concerts` & `Stand-up Comedy`) | Event Details & Zone Availability |
|---|---|
| ![Evently Homepage Desktop](docs/screenshots/home-desktop.png) | ![Evently Event Details](docs/screenshots/event-details.png) |

### Interactive 2D Seat Selection, Seat Locks & Stage Sightline Preview
| 2D SVG Seat Map & 5-Min Lock Timer | View from Seat Sightline Modal | Mobile 2D Seat Map (`390×844`) |
|---|---|---|
| ![2D SVG Seat Map](docs/screenshots/seat-map-2d.png) | ![View from Seat Modal](docs/screenshots/seat-view-preview.png) | ![Mobile 2D Seat Map](docs/screenshots/seat-map-mobile.png) |

### Digital QR Ticket, My Bookings Waitlist Dashboard & Admin Dashboard
| Confirmation & QR Ticket | My Bookings & QR Ticket Modal | Admin Dashboard |
|---|---|---|
| ![Booking Confirmation QR](docs/screenshots/booking-confirmation.png) | ![My Bookings QR Modal](docs/screenshots/my-bookings-qr-modal.png) | ![Evently Admin Dashboard](docs/screenshots/admin-dashboard.png) |

---

## Deployment Notes

- **Frontend (Vercel):** Deploy `frontend/` with `VITE_API_BASE_URL` pointing to the deployed FastAPI URL. `frontend/vercel.json` handles SPA client-side routing fallbacks.
- **Backend (Render):** Use `render.yaml` (runs `alembic upgrade head` in `preDeployCommand`, starts Uvicorn, configures `/api/health`, and expects `STORAGE_PROVIDER=s3` with S3/R2/Supabase Storage credentials for durable poster persistence).

---

## My AI Usage

AI assistance was used throughout this assessment in a structured TDD workflow, with all business invariants, database locking behavior, and security boundaries manually inspected and verified through tests:

- **Planning & Specification Alignment:** Reviewed the product requirements, frontend/backend schemas, and stack constraints to map out a 9-phase delivery plan and resolve stack compatibility (`SQLAlchemy + Alembic` instead of TypeScript Drizzle ORM with FastAPI).
- **Test-Driven Backend Development:** Used AI to draft failing Pytest specs (`test_health.py`, `test_models.py`, `test_auth.py`, `test_events.py`, `test_bookings.py`, `test_poster_upload.py`) before implementing SQLAlchemy models, Alembic migrations, Argon2/JWT authentication, RBAC guards, `SELECT ... FOR UPDATE` booking/cancellation transactions, multi-threaded PostgreSQL concurrency barrier tests, and the poster storage adapter.
- **Frontend Implementation & Tests:** Used AI to scaffold React + TypeScript + Tailwind components, context-based auth routing, simulated checkout/booking flows, dark-themed admin dashboard views, and corresponding Vitest + React Testing Library specs.
- **Verification & Review:** Verified every commit incrementally by running `pytest` against live PostgreSQL 17, `vitest run`, `tsc -b && vite build`, and end-to-end Chrome verification across desktop and mobile viewports. Complete conversation logs belong in `prompts/`.
