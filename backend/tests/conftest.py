import os
from pathlib import Path

import pytest
from alembic import command
from alembic.config import Config
from dotenv import load_dotenv
from fastapi.testclient import TestClient
from sqlalchemy import text

BACKEND_DIR = Path(__file__).resolve().parent.parent
load_dotenv(BACKEND_DIR / ".env")

test_db_url = (
    os.environ.get("TEST_DATABASE_URL")
    or "postgresql+psycopg://postgres:postgres@localhost:5432/evently_test"
)
os.environ["DATABASE_URL"] = test_db_url
os.environ.setdefault("JWT_SECRET_KEY", "test-secret-key-for-unit-tests-only-32chars")
os.environ.setdefault("FRONTEND_ORIGIN", "http://localhost:5173")

from app.database import SessionLocal, engine, get_db  # noqa: E402
from app.main import app  # noqa: E402
from app.services.auth_service import seed_admin_user  # noqa: E402


@pytest.fixture(scope="session")
def migrated_database():
    assert engine.url.database == "evently_test", (
        f"Refusing to run tests against non-test database: {engine.url.database}"
    )
    alembic_cfg = Config(str(BACKEND_DIR / "alembic.ini"))
    command.upgrade(alembic_cfg, "head")
    yield
    engine.dispose()


@pytest.fixture
def db_session(migrated_database):
    session = SessionLocal()
    try:
        yield session
    finally:
        session.rollback()
        session.close()
        with engine.begin() as connection:
            connection.execute(
                text(
                    "TRUNCATE TABLE notifications, waitlist_entries, seat_locks, booking_seats, booking_history, bookings, event_seats, events, seats, seating_sections, venues, users RESTART IDENTITY CASCADE"
                )
            )


@pytest.fixture
def client(db_session):
    def override_get_db():
        yield db_session

    app.dependency_overrides[get_db] = override_get_db
    with TestClient(app) as test_client:
        yield test_client
    app.dependency_overrides.clear()


@pytest.fixture
def user_token_factory(client):
    def _create_user_headers(
        email: str = "user@example.com",
        password: str = "StrongPassword123",
        name: str = "Evently User",
    ) -> dict[str, str]:
        res = client.post(
            "/api/auth/register",
            json={"name": name, "email": email, "password": password},
        )
        assert res.status_code == 201
        return {"Authorization": f"Bearer {res.json()['access_token']}"}

    return _create_user_headers


@pytest.fixture
def admin_headers(client, db_session):
    seed_admin_user(
        db_session,
        name="Evently Admin",
        email="admin@evently.local",
        password="AdminPassword123",
    )
    login = client.post(
        "/api/auth/login",
        json={"email": "admin@evently.local", "password": "AdminPassword123"},
    )
    assert login.status_code == 200
    return {"Authorization": f"Bearer {login.json()['access_token']}"}
