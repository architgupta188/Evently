import os
from pathlib import Path

from dotenv import load_dotenv

BACKEND_DIR = Path(__file__).resolve().parent.parent
load_dotenv(BACKEND_DIR / ".env")

test_db_url = (
    os.environ.get("TEST_DATABASE_URL")
    or "postgresql+psycopg://postgres:postgres@localhost:5432/evently_test"
)
os.environ["DATABASE_URL"] = test_db_url
os.environ.setdefault("JWT_SECRET_KEY", "test-secret-key-for-unit-tests-only-32chars")
os.environ.setdefault("FRONTEND_ORIGIN", "http://localhost:5173")
