import os
from pathlib import Path

import pytest
from alembic import command
from alembic.config import Config
from dotenv import load_dotenv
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

from app.database import SessionLocal, engine  # noqa: E402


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
                    "TRUNCATE TABLE booking_history, bookings, events, users RESTART IDENTITY CASCADE"
                )
            )
