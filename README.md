<div align="center">

# Evently — Full-Stack Event Ticket Booking System

**Discover live concerts and stand-up comedy, preview stage sightlines, lock exact seats in real time, and confirm digital QR tickets backed by PostgreSQL transactional concurrency.**

[![Backend CI](https://img.shields.io/badge/Backend-FastAPI_%2B_PostgreSQL_17-743014?style=flat-square)](backend/)
[![Frontend](https://img.shields.io/badge/Frontend-React_19_%2B_TypeScript_%2B_Vite-84592B?style=flat-square)](frontend/)
[![Styling](https://img.shields.io/badge/UI-Tailwind_CSS_v4_%2B_Framer_Motion-9D9167?style=flat-square)](frontend/)
[![Tests](https://img.shields.io/badge/Verified-54_Pytest_%2B_26_Vitest-442D1C?style=flat-square)](TEST_REPORT.md)

[Features](#key-features) • [Architecture](#architecture--tech-stack) • [Project Structure](#project-structure) • [Local Setup](#local-development-setup) • [Testing](#testing--quality-checks) • [Screenshots](#application-screenshots) • [My AI Usage](#my-ai-usage)

</div>

---
Live Link(Demo)- https://evently-india.vercel.app

## Overview

Evently is a full-stack event discovery and interactive seat-booking web application built with **React 19 + TypeScript + Tailwind CSS v4 + Framer Motion** on the frontend and **FastAPI + SQLAlchemy 2.x + Alembic + PostgreSQL 17** on the backend.

It supports end-to-end event discovery across **Live Concerts** and **Stand-up Comedy**, an interactive **2D SVG auditorium seat map** with **View from Seat** stage sightline previews, **5-minute PostgreSQL-backed temporary seat locks**, a **FIFO Smart Waitlist** with in-app notifications, deterministic **QR digital tickets**, and an **Admin Console** for event, venue, seating, and poster management.

---

## Key Features

### User Discovery & Booking Experience
- **Editorial Warm Cream & Wine Design:** Warm cream canvas (`#F5EDDD`), golden batter accents (`#E8D1A7`), elevated surfaces (`#FFF9EF`), cocoa ink (`#442D1C`), and terracotta-wine CTAs (`#743014`) paired with `Newsreader`, `Plus Jakarta Sans`, and `Inter` typography.
- **Discovery & Personalization:** Concert & comedy hero with live-performance photography (`frontend/public/posters/`), Featured Spotlight with live countdown, dedicated **Live Concerts** and **Stand-up Comedy** sections, multi-criteria search (`name`, `venue`, `category`, date range, and `₹` price range), wishlist heart toggles, trending badges, and `For You` recommendations.
- **Event Details & Group Booking:** Live `Days / Hrs / Min / Sec` countdown, `Add to Calendar` (`.ics` & Google Calendar), animated **VIP / Premium / General** tier availability cards, quick `2 Together` / `4 Together` adjacent seat selection with shareable links, and a simulated checkout summary with downloadable QR tickets.

### Interactive 2D Seat Map, Temporary Seat Locks & Smart Waitlist
- **2D SVG Auditorium & Sightline Preview:** Smooth zoom/pan auditorium layout distinguishing **VIP**, **Premium**, and **General** zones with **View from Seat** stage distance and viewing angle previews (`GET /api/events/{id}/seats/{seat_id}/preview`).
- **5-Minute PostgreSQL Seat Locks:** Selecting seats acquires a backend-enforced temporary lock (`POST /api/events/{id}/seat-locks`, `SEAT_LOCK_SECONDS=300`, partial unique index `uq_active_seat_lock`) with a live `SeatLockTimer` countdown. Expired locks are cleaned up inline and by a 30-second background worker, and active locks convert atomically into booked seats at checkout.
- **FIFO Smart Waitlist:** Sold-out events or sections offer **Join Waitlist** (`POST /api/events/{id}/waitlist`, up to 4 tickets per entry). Seat cancellations or expired locks trigger FIFO allocation with a configurable **15-minute** in-app notification window (`WAITLIST_NOTIFICATION_MINUTES=15`, `/api/notifications/me`) synced across the Header Bell and My Bookings Waitlist Dashboard—never auto-booking without explicit user confirmation.

### Backend Concurrency, Security & Data Integrity
- **Transactional Concurrency Control:** Venue hierarchy (`venues → seating_sections → seats → event_seats → booking_seats`) locks selected `event_seats` in sorted ID order via `SELECT ... FOR UPDATE`, reinforced by PostgreSQL partial unique index `uq_active_booking_seat` (`WHERE is_active = true`) to guarantee zero double-booking under concurrent requests.
- **Pricing & Deletion Integrity:** Ticket prices use exact `Decimal` (`Numeric(10, 2)`), format in INR (`₹`), and snapshot onto each booked seat. Events with any confirmed or cancelled booking history cannot be deleted (`409 Conflict` + `ON DELETE RESTRICT`).
- **Authentication & RBAC:** Argon2 password hashing (`pwdlib`), HS256 JWT tokens (`PyJWT`), public registration (`POST /api/auth/register`, locked to `user` role), shared login (`POST /api/auth/login`), and idempotent admin seeding (`python -m app.seed_admin`).
- **Poster Storage Adapter:** Admin uploads (`POST /api/events/{id}/poster`) validate PNG/JPEG/WebP magic bytes and a 5 MB cap via a pluggable `StorageAdapter` (`LocalStorageAdapter` for local dev, `S3StorageAdapter` for production).

### Admin Console
- Espresso cocoa sidebar (`#442D1C`) over a warm cream workspace with summary metrics (`Total Events`, `Total Bookings`, `Available Seats`), searchable event table, inline seat-addition modal, create/edit workflows with category presets, venue seating templates + zone price overrides, and poster uploader.

---

## Architecture & Tech Stack

```text
React 19 + TypeScript (Vite) ──▶ FastAPI REST API (Routes → Services) ──▶ SQLAlchemy 2.x ──▶ PostgreSQL 17
       │                                      │                                  │
  2D SVG Seat Map                      Argon2 + JWT Auth                 SELECT ... FOR UPDATE
  Lock Countdown                       Waitlist FIFO Worker              Partial Unique Indexes
  QR Ticket Download                   StorageAdapter (Local/S3)         Alembic Migrations
```

| Layer | Technologies | Responsibility |
|---|---|---|
| **Frontend** | React 19, TypeScript, Vite, Tailwind CSS v4, Framer Motion | Responsive discovery UI, interactive 2D SVG seat map, lock countdown, QR tickets, admin console |
| **Backend** | Python 3.12, FastAPI, Pydantic v2, PyJWT, `pwdlib` (Argon2) | REST API routers, RBAC guards, seat-lock & waitlist services, background expiry cleanup |
| **Database & Migrations** | PostgreSQL 17, SQLAlchemy 2.x, `psycopg`, Alembic | Relational schema, `SELECT ... FOR UPDATE` row locking, partial unique constraints, migrations |
| **Testing & CI** | Pytest, Vitest, React Testing Library, GitHub Actions | PostgreSQL multi-thread concurrency tests, component/unit tests, automated CI pipeline |

---

## Project Structure

```text
.
├── .github/workflows/ci.yml        # GitHub Actions CI (PostgreSQL 17 + Pytest + Vitest + Vite build)
├── backend/
│   ├── alembic/                    # Alembic environment & database migrations
│   ├── app/
│   │   ├── core/                   # Settings, Argon2/JWT security, error handlers, StorageAdapter
│   │   ├── models/                 # User, Event, Venue, Section, Seat, SeatLock, Waitlist, Booking models
│   │   ├── routes/                 # Health, auth, venues, events, seat locks, waitlist, notifications, admin
│   │   ├── schemas/                # Pydantic request/response contracts
│   │   ├── services/               # Transactional booking, lock expiry & FIFO waitlist services
│   │   ├── seed_admin.py           # Idempotent admin bootstrap CLI (ADMIN_EMAIL / ADMIN_PASSWORD)
│   │   └── seed_sample.py          # Optional sample Live Concerts & Stand-up Comedy seeder
│   ├── tests/                      # Pytest integration & multi-thread concurrency test suite
│   └── .env.example                # Backend environment template
├── docs/
│   └── screenshots/                # Verified desktop & mobile application screenshots
├── frontend/
│   ├── public/posters/             # Real live-performance event poster photography
│   ├── src/                        # Components, layouts, pages, AuthContext, API client modules
│   ├── tests/                      # Vitest + React Testing Library suite
│   ├── vercel.json                 # SPA routing fallback configuration for Vercel
│   └── .env.example                # Frontend environment template
├── prompts/                        # Complete, unedited AI chat transcripts & PDF export (redacted)
├── render.yaml                     # Render deployment blueprint (FastAPI + Managed PostgreSQL)
├── README.md
└── TEST_REPORT.md                  # Detailed automated test & verification report
```

---

## Local Development Setup

### 1. Prerequisites
- **Python 3.12+**
- **Node.js 20+** (verified on v24.15.0)
- **PostgreSQL 17**

On macOS with Homebrew:
```bash
brew install postgresql@17
brew services start postgresql@17
```

### 2. Clone Repository & Create Databases
```bash
git clone https://github.com/architgupta188/Evently.git
cd Evently

psql -h localhost -d postgres -c "CREATE ROLE postgres WITH LOGIN SUPERUSER PASSWORD 'postgres';"
createdb -h localhost -O postgres evently
createdb -h localhost -O postgres evently_test
```

### 3. Backend Setup (FastAPI + PostgreSQL 17)
```bash
cd backend
python3.12 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
# Update JWT_SECRET_KEY, ADMIN_EMAIL, and ADMIN_PASSWORD inside backend/.env

alembic upgrade head
ADMIN_EMAIL=admin@evently.local ADMIN_PASSWORD=ChangeMe123! python -m app.seed_admin
python -m app.seed_sample   # Optional: seeds sample concerts & comedy events with interactive 2D seats

uvicorn app.main:app --reload --port 8000
```
- **API Base URL:** `http://localhost:8000`
- **Swagger Docs:** `http://localhost:8000/docs`
- **Health Check:** `http://localhost:8000/api/health`

### 4. Frontend Setup (React + Vite)
Open a new terminal from the repository root:
```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```
- **Application URL:** `http://localhost:5173`

### 5. Environment Variables Reference

<details>
<summary>Backend (<code>backend/.env.example</code>) & Frontend (<code>frontend/.env.example</code>) variables</summary>

| File | Variable | Default / Example | Purpose |
|---|---|---|---|
| `backend/.env` | `DATABASE_URL` | `postgresql+psycopg://postgres:postgres@localhost:5432/evently` | Development PostgreSQL connection (`postgres://` / `postgresql://` auto-normalize for psycopg3) |
| `backend/.env` | `TEST_DATABASE_URL` | `postgresql+psycopg://postgres:postgres@localhost:5432/evently_test` | Isolated test PostgreSQL connection |
| `backend/.env` | `JWT_SECRET_KEY` | `replace-with-a-long-random-secret` | HS256 JWT signing secret |
| `backend/.env` | `ACCESS_TOKEN_EXPIRE_MINUTES` | `60` | JWT expiration window |
| `backend/.env` | `FRONTEND_ORIGIN` | `http://localhost:5173` | Comma-separated allowed CORS origins |
| `backend/.env` | `FRONTEND_ORIGIN_REGEX` | — | Optional regex for Vercel preview URLs (e.g. `https://evently-.*\.vercel\.app`) |
| `backend/.env` | `SEAT_LOCK_SECONDS` | `300` | 5-minute temporary seat lock TTL |
| `backend/.env` | `WAITLIST_NOTIFICATION_MINUTES` | `15` | Smart waitlist notification hold window |
| `backend/.env` | `EXPIRY_CLEANUP_INTERVAL_SECONDS` | `30` | Background expiry worker interval |
| `backend/.env` | `STORAGE_PROVIDER` | `local` | `local` (dev) or `s3` (production object storage) |
| `backend/.env` | `STORAGE_PUBLIC_URL` / `STORAGE_REGION` | — / `auto` | Public bucket CDN URL & region for R2 / S3 / Supabase Storage |
| `backend/.env` | `ADMIN_EMAIL` / `ADMIN_PASSWORD` | — | Used by `python -m app.seed_admin` |
| `frontend/.env` | `VITE_API_BASE_URL` | `http://localhost:8000` | Backend API URL used by Vite client |

</details>

---

## Testing & Quality Checks

### Backend Integration & Concurrency Suite
Runs against the isolated PostgreSQL 17 `evently_test` database (including multi-threaded `SELECT ... FOR UPDATE` barrier concurrency checks):
```bash
cd backend
.venv/bin/pytest
```

### Frontend Component Tests & Production Build
Runs Vitest + React Testing Library specs followed by strict TypeScript (`tsc -b`) and Vite production bundling:
```bash
cd frontend
npm run test
npm run build
```

See [TEST_REPORT.md](TEST_REPORT.md) for test suite details across backend and frontend modules.

---

## Application Screenshots

All user, seat-map, lock-timer, QR ticket, waitlist, and admin workflows were verified live against the local FastAPI + PostgreSQL 17 backend:

### Homepage Discovery & Event Details
| Desktop Homepage (`Live Concerts` & `Stand-up Comedy`) | Event Details & Tier Availability | Mobile Homepage (`390×844`) |
| :---: | :---: | :---: |
| ![Evently Homepage Desktop](docs/screenshots/home-desktop.png) | ![Evently Event Details](docs/screenshots/event-details.png) | ![Evently Mobile Homepage](docs/screenshots/home-mobile.png) |

### Interactive 2D Seat Selection, 5-Min Seat Locks & Stage Sightline Preview
| 2D SVG Seat Map & Lock Countdown | View from Seat Sightline Modal | Mobile 2D Seat Map (`390×844`) |
| :---: | :---: | :---: |
| ![2D SVG Seat Map](docs/screenshots/seat-map-2d.png) | ![View from Seat Modal](docs/screenshots/seat-view-preview.png) | ![Mobile 2D Seat Map](docs/screenshots/seat-map-mobile.png) |

### Checkout Confirmation, QR Tickets, Waitlist & Admin Console
| Booking Confirmation & QR Ticket | My Bookings & Waitlist Dashboard |
| :---: | :---: |
| ![Booking Confirmation QR](docs/screenshots/booking-confirmation.png) | ![My Bookings Dashboard](docs/screenshots/my-bookings.png) |

| Scannable QR Ticket Modal | Admin Dashboard |
| :---: | :---: |
| ![My Bookings QR Modal](docs/screenshots/my-bookings-qr-modal.png) | ![Evently Admin Dashboard](docs/screenshots/admin-dashboard.png) |

---

## Production Deployment (Vercel + Render)

### 1. Backend & PostgreSQL (Render)
[`render.yaml`](render.yaml) configures both the Managed PostgreSQL 17 database (`evently-db`) and the FastAPI Web Service (`evently-api`):

1. **Create a Render Blueprint** from this repository (or create a PostgreSQL database + Python Web Service with Root Directory set to `backend`).
2. **Build & Start Commands:**
   - **Build Command:** `pip install -r requirements.txt`
   - **Start Command:** `alembic upgrade head && uvicorn app.main:app --host 0.0.0.0 --port $PORT --workers 1`
   - **Health Check Path:** `/api/health` (`200 OK` when `SELECT 1` succeeds; `503` if PostgreSQL is unreachable).
   - **Why `--workers 1`?** FastAPI's `lifespan` runs `_expiry_cleanup_worker` immediately on startup and every `EXPIRY_CLEANUP_INTERVAL_SECONDS` (`30s`) to expire stale 5-minute seat locks and trigger FIFO waitlist notifications cleanly without duplicate worker loops.
3. **Database URL Normalization:** Render supplies `postgres://` or `postgresql://` connection strings; [`backend/app/core/config.py`](backend/app/core/config.py) automatically converts them to `postgresql+psycopg://` for SQLAlchemy and Alembic.
4. **Configure External Object Storage (`STORAGE_PROVIDER=s3`):** Render container disks are ephemeral, so configure an S3-compatible bucket (Cloudflare R2, AWS S3, or Supabase Storage S3):
   - Set `STORAGE_BUCKET`, `STORAGE_ACCESS_KEY`, `STORAGE_SECRET_KEY`, `STORAGE_ENDPOINT`, `STORAGE_PUBLIC_URL`, and `STORAGE_REGION`.
5. **Bootstrap Admin & Sample Events (One-Time in Render Shell):**
   ```bash
   python -m app.seed_admin
   python -m app.seed_sample   # Optional: populate sample concerts & stand-up events
   ```

### 2. Frontend (Vercel)
1. **Import the repository in Vercel** and set **Root Directory** to `frontend`.
2. [`frontend/vercel.json`](frontend/vercel.json) configures Vite (`npm run build` → `dist`) and SPA client-side route rewrites (`/(.*) → /index.html`) plus static caching for `/posters/*`.
3. Add **Environment Variable** in Vercel:
   - `VITE_API_BASE_URL` = `https://<your-render-service>.onrender.com` (no trailing slash).
4. **Update Render CORS Env Vars** with your live Vercel URL(s) and redeploy/restart `evently-api`:
   - `FRONTEND_ORIGIN` = `https://<your-project>.vercel.app`
   - `FRONTEND_ORIGIN_REGEX` = `https://<your-project>-.*\.vercel\.app` *(optional, for Vercel preview URLs)*

---

## My AI Usage

AI coding assistants were used throughout this assessment in a structured, test-driven workflow where database constraints, concurrency guarantees, authentication boundaries, and UI behavior were verified empirically before moving forward.

### AI Tools Used
- **Antigravity (Google DeepMind coding agent):** Primary implementation partner for codebase inspection, Test-Driven Development (Red-Green-Refactor), PostgreSQL migrations, FastAPI services, React/Tailwind UI construction, live Chrome verification, and test execution.
- **ChatGPT:** Used for UI visual direction, warm editorial color-palette exploration, feature ideation, and layout critique.

### How AI Was Used
1. **Architecture & Specification Alignment:** Mapped product requirements and stack rules into phased milestones, resolving ORM compatibility (`SQLAlchemy 2.x + Alembic` with FastAPI and PostgreSQL 17) while preserving mandatory deletion, RBAC, and currency invariants.
2. **Backend Red-Green-Refactor TDD:** Wrote failing Pytest integration and concurrency specs (`test_health.py`, `test_models.py`, `test_auth.py`, `test_events.py`, `test_bookings.py`, `test_seat_locks.py`, `test_waitlist.py`, `test_poster_upload.py`) before implementing transactional seat locking (`SELECT ... FOR UPDATE` + partial unique indexes), 5-minute TTL expiration cleanup, FIFO waitlist allocation, and the poster storage adapter.
3. **Frontend & UI Evolution:** Scaffolded modular React + TypeScript components, implemented the 2D SVG auditorium with stage sightline previews and lock countdowns, refined the theme from initial dark UI drafts to the current Warm Cream & Wine editorial design with real concert/stand-up photography, removed unneeded 3D/chrome clutter per design feedback, and verified component specs in Vitest.
4. **End-to-End Verification & Documentation:** Verified API health, PostgreSQL state transitions, and responsive desktop/mobile flows in Chrome DevTools, updated automated test reports, and captured live application screenshots.

### Workflow Reflection
- **What worked well:** Writing PostgreSQL multi-thread barrier tests and strict schema constraints upfront caught race conditions early and made later feature additions (5-minute seat locks and FIFO waitlist releases) safe to integrate without regressing core bookings.
- **Where human oversight mattered:** Visual hierarchy, color palette restraint, removing heavy/distracting 3D canvas complexity in favor of a crisp 2D auditorium experience, and keeping the test environment isolated (`evently_test` vs. `evently`) required explicit review and clear acceptance checks rather than accepting first-pass generated defaults.

### Complete AI Conversation Archives
Unedited AI chat transcripts (redacted only for credentials/local machine paths) are preserved in [`prompts/`](prompts/):
- [`prompts/antigravity-session-transcript.jsonl`](prompts/antigravity-session-transcript.jsonl) — Complete Antigravity session log
- [`prompts/Chatgpt_Chat_his_.pdf`](prompts/Chatgpt_Chat_his_.pdf) — Complete ChatGPT UI/design consultation export
