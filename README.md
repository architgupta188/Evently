# Evently — Full-Stack Event Ticket Booking System

Evently is a responsive concert and live-event discovery and ticket-booking web application built with **React + TypeScript + Tailwind CSS** on the frontend and **FastAPI + SQLAlchemy 2.x + Alembic + PostgreSQL 17** on the backend.

## Architecture & Key Features

- **Backend (`Router → Service → SQLAlchemy → PostgreSQL`)**
  - **Authentication & RBAC:** Argon2 password hashing (`pwdlib`), HS256 JWT tokens (`PyJWT`), public user registration (`POST /api/auth/register` always assigns `user` role), shared login (`POST /api/auth/login`), and idempotent admin bootstrap CLI (`python -m app.seed_admin`).
  - **Events & Search:** Upcoming event listing (`GET /api/events`), multi-criteria search (`GET /api/events/search` by name, venue, category, date range, and price range), event details (`GET /api/events/{id}`), and admin-only event creation, update, deletion, and seat additions.
  - **Concurrency-Safe Booking & Cancellation:** PostgreSQL transactions with `SELECT ... FOR UPDATE` row locking prevent overselling and concurrent double cancellations. Prices are stored and computed in exact `Decimal` (`Numeric(10, 2)`), formatted in INR (`₹`) in the UI, and snapshotted at booking time (`unit_price_at_booking`, `total_price`).
  - **Event Deletion Integrity:** Events with any confirmed or cancelled booking history cannot be deleted (`409 Conflict` + `ON DELETE RESTRICT`).
  - **Poster Storage Adapter:** Admin poster uploads (`POST /api/events/{id}/poster`) validate PNG/JPEG/WebP magic bytes and a 5 MB limit via a configurable `StorageAdapter` (`LocalStorageAdapter` for development; `S3StorageAdapter` for production object storage).
- **Frontend (React 19 + TypeScript + Vite + Tailwind CSS v4)**
  - **Customer Experience:** Warm white surfaces (`#FAFAF9` / `#FFFFFF`) with orange accents (`#F97316`), `Concerts` first category filter (extensible category model), event details with disabled states for sold-out/started shows, simulated checkout clearly stating no real payment is charged, confirmation page displaying the Booking Reference ID, and `My Bookings` with a cancellation confirmation modal.
  - **Admin Experience:** Dark slate dashboard (`#0F172A` / `#1E293B`) displaying `Total Events`, `Total Bookings`, and `Available Seats`, event management table, inline seat-addition dialog, create/edit forms, and poster uploader.

---

## Project Structure

```text
.
├── .github/workflows/ci.yml   # GitHub Actions CI (Postgres 17 + Pytest + Vitest + Vite build)
├── backend/
│   ├── alembic/               # Alembic environment & schema migrations
│   ├── app/
│   │   ├── core/              # Config, security, exceptions, poster storage adapter
│   │   ├── models/            # SQLAlchemy User, Event, Booking, BookingHistory models
│   │   ├── routes/            # Health, auth, events, bookings, admin API routers
│   │   ├── schemas/           # Pydantic request/response schemas
│   │   ├── services/          # Business & transactional service layer
│   │   ├── seed_admin.py      # Admin bootstrap CLI (ADMIN_EMAIL / ADMIN_PASSWORD)
│   │   └── seed_sample.py     # Optional sample concert seeder for local development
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
python -m app.seed_sample   # Optional: adds 4 sample upcoming concerts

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

See [TEST_REPORT.md](TEST_REPORT.md) for the complete breakdown of all 37 backend tests and 17 frontend tests.

---

## Screenshots & Live Verification

All user and admin flows were verified end-to-end in Google Chrome against the local FastAPI + PostgreSQL 17 backend:

### Homepage Discovery (Desktop & Mobile)
| Desktop (`1440×900`) | Mobile (`390×844`) |
|---|---|
| ![Evently Homepage Desktop](docs/screenshots/home-desktop.png) | ![Evently Homepage Mobile](docs/screenshots/home-mobile.png) |

### Event Details & Booking Confirmation
| Event Details | Booking Confirmation |
|---|---|
| ![Evently Event Details](docs/screenshots/event-details.png) | ![Evently Booking Confirmation](docs/screenshots/booking-confirmation.png) |

### My Bookings & Dark-Themed Admin Dashboard
| My Bookings | Admin Dashboard |
|---|---|
| ![Evently My Bookings](docs/screenshots/my-bookings.png) | ![Evently Admin Dashboard](docs/screenshots/admin-dashboard.png) |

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
