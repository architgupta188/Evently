# Antigravity Build Instructions — Evently

You are working on **Evently**, an Incubyte full-stack Event Ticket Booking System assessment.

Before coding:
1. Read `PRD.md`, `FRONTEND_SCHEMA.md`, `BACKEND_SCHEMA.md` and `TECH_STACK.md` completely.
2. Treat `PRD.md` and the Incubyte assessment requirements as the source of truth.
3. Inspect the existing workspace. Do not overwrite useful existing work without checking.
4. Create a short implementation plan and identify any ambiguity before making structural decisions.
5. Use the exact compatible stack: React + TypeScript + Vite + Tailwind on the frontend; Python + FastAPI + PostgreSQL + SQLAlchemy + Alembic on the backend. Do not use Drizzle ORM with FastAPI.

Implementation rules:
- Keep code concise, readable and natural. Avoid overengineering and unnecessary abstractions.
- Implement all mandatory assessment requirements before optional enhancements.
- Use TDD: write a failing test, implement the smallest correct change, then refactor.
- Make small, meaningful Git commits. Do not fabricate commit history.
- Never hardcode secrets. Create `.env.example` files.
- Enforce authorization in the backend.
- Use PostgreSQL transactions and concurrency protection to prevent overselling and double cancellation.
- Use decimal/numeric types for money and timezone-aware timestamps.
- Do not add real payment processing. Checkout is simulated and must clearly say no payment is taken.
- Implement poster upload through a storage abstraction. Local storage may be used for development; production needs durable storage.
- Add loading, empty, validation, success and error states in the UI.
- Keep the design premium and modern: white user-facing pages, orange accents, dark admin dashboard, subtle animation.
- The first category in the UI is Concerts, but the backend category field should remain extensible.
- Do not invent features or claim features are complete when they are not.

Required assessment deliverables:
- Fresh Git repository with first commit dated after receiving the assessment.
- Full-stack application and persistent database.
- Automated tests and test report.
- Comprehensive README with setup steps, screenshots and a `My AI Usage` section.
- Complete, unedited AI chat exports in `prompts/`.
- AI co-author trailers on commits where AI was used, following the assessment instructions.
- Optional live deployment to Vercel and Render.

Build in this order:
1. Repository and frontend/backend scaffolding.
2. PostgreSQL connection, SQLAlchemy models and Alembic migrations.
3. Authentication and role authorization.
4. Event APIs and admin event management.
5. Booking/cancellation services with transaction safety and tests.
6. Frontend event discovery, details, login/register, checkout and bookings.
7. Admin dashboard and poster upload.
8. Full integration, error handling, responsive polish and accessibility.
9. CI, deployment, README, screenshots and test report.

At each phase:
- State what you are implementing.
- List files created or changed.
- Run the relevant tests.
- Report test results honestly.
- Do not move on while a critical test is failing.

Start by presenting the repository setup plan and proposed initial file tree. Then implement the first small, testable step.
