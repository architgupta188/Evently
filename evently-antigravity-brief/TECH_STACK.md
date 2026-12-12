# Evently — Technology Stack and Engineering Decisions

## 1. Approved stack

| Area | Choice | Reason |
|---|---|---|
| Frontend framework | React 19 | Component-based SPA |
| Language | TypeScript | Safer frontend contracts |
| Build tool | Vite | Fast development/build |
| Styling | Tailwind CSS | Consistent responsive UI |
| Routing | React Router | Client-side routes |
| 2D Seat Map | Native SVG | Crisp, accessible, responsive 2D seat selection & sightline preview |
| 3D Seat Map | Three.js + `@react-three/fiber` v9 | Interactive 3D venue stage, zoom, orbit, seat POV preview, and touch controls |
| UI Animation & QR | Framer Motion + `qrcode.react` | Restrained motion transitions and SVG digital QR entry tickets |
| Backend framework | FastAPI | Python REST API |
| Backend language | Python | Selected project requirement |
| Database | PostgreSQL | Relational data and transactions |
| ORM | SQLAlchemy 2.x | Python-compatible ORM |
| Migrations | Alembic | Versioned schema changes |
| Validation | Pydantic | API request/response validation |
| Authentication | JWT | Token-based protected endpoints |
| Password hashing | Argon2 or bcrypt via a maintained library | Never store plain-text passwords |
| Backend testing | Pytest + HTTPX | Unit and API integration tests |
| Frontend testing | Vitest + React Testing Library | Component and UI behavior tests |
| Version control | Git + GitHub | Commit history and collaboration |
| CI | GitHub Actions | Automated checks |
| Frontend hosting | Vercel | React SPA deployment |
| Backend hosting | Render | FastAPI service deployment |
| Database hosting | Managed PostgreSQL | Persistent production database |
| Image storage | S3-compatible/object storage or image hosting provider | Durable event poster storage |

## 2. Important compatibility decision

The originally selected combination was Python + FastAPI + PostgreSQL + Drizzle ORM. Drizzle ORM targets TypeScript/JavaScript runtimes; it is not a Python ORM.

Use **SQLAlchemy + Alembic** for this FastAPI backend. Keep the rest of the selected stack unchanged.

## 3. Environment variables

### Frontend `.env.example`

```env
VITE_API_BASE_URL=http://localhost:8000
```

### Backend `.env.example`

```env
DATABASE_URL=postgresql+psycopg://user:password@localhost:5432/evently
JWT_SECRET_KEY=replace-with-a-long-random-secret
JWT_ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=60
FRONTEND_ORIGIN=http://localhost:5173
APP_ENV=development
SEAT_LOCK_SECONDS=300
WAITLIST_NOTIFICATION_MINUTES=15
STORAGE_PROVIDER=local
STORAGE_BUCKET=
STORAGE_ACCESS_KEY=
STORAGE_SECRET_KEY=
STORAGE_ENDPOINT=
```

Use a local storage adapter only for development. Configure durable object storage for deployment. Never commit real `.env` files or secrets.

## 4. Local development commands

Commands may be adjusted to match the generated project files.

### Backend

```bash
cd backend
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload
```

API docs should be available at `/docs` in development.

### Frontend

```bash
cd frontend
npm install
npm run dev
```

## 5. Quality checks

Backend:
```bash
pytest
```

Frontend:
```bash
npm run test
npm run build
```

CI should install dependencies, run backend tests, run frontend tests and build the frontend. Do not deploy if required checks fail.

## 6. Engineering rules

- Use TDD: Red → Green → Refactor.
- Keep functions focused and code concise.
- Prefer clear names over excessive comments.
- Validate all inputs on the backend.
- Keep business rules in service functions, not UI components.
- Use database transactions for booking and cancellation.
- Use timezone-aware datetimes.
- Use decimal/numeric values for ticket prices, not floating-point arithmetic.
- Keep secrets in environment variables.
- Add meaningful Git commits as work progresses.
- Do not copy code from other repositories.
- Document AI assistance honestly.

## 7. Deployment outline

### Vercel
- Deploy the frontend project.
- Set `VITE_API_BASE_URL` to the deployed API URL.
- Configure SPA route fallback if needed.

### Render
- Deploy the FastAPI backend.
- Configure the production database URL and secrets.
- Configure CORS for the Vercel domain.
- Configure persistent/object storage for poster uploads.
- Add a health endpoint for deployment checks.

### PostgreSQL
- Use a persistent managed PostgreSQL instance.
- Run Alembic migrations during deployment using a controlled release step.
- Never use an in-memory database for the application.

## 8. Assessment-specific repository requirements

- Create a fresh repository for this assessment.
- The first commit must be dated after the assessment was received.
- Keep meaningful TDD commits.
- For AI-assisted commits, add the required co-author trailer as described in the assessment.
- Include a `README.md` section titled `My AI Usage`.
- Put complete, unedited AI conversation exports in `prompts/`.
- Include screenshots and a test report.
- Submit a public Git repository link or a verified Git bundle.
