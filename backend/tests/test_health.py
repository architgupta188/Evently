from unittest.mock import MagicMock, patch

from fastapi.testclient import TestClient
from sqlalchemy.exc import OperationalError

from app.core.config import Settings
from app.database import check_database_connection, engine
from app.main import app


def test_settings_loads_expected_defaults(monkeypatch):
    monkeypatch.setenv("DATABASE_URL", "postgresql+psycopg://u:p@localhost:5432/db")
    monkeypatch.setenv("JWT_SECRET_KEY", "super-secret-value")
    monkeypatch.setenv("FRONTEND_ORIGIN", "http://localhost:5173, https://evently.vercel.app")

    settings = Settings()

    assert settings.database_url == "postgresql+psycopg://u:p@localhost:5432/db"
    assert settings.jwt_algorithm == "HS256"
    assert settings.access_token_expire_minutes == 60
    assert settings.cors_origins == [
        "http://localhost:5173",
        "https://evently.vercel.app",
    ]


def test_check_database_connection_returns_true_on_select_1():
    mock_conn = MagicMock()
    mock_ctx = MagicMock()
    mock_ctx.__enter__.return_value = mock_conn
    mock_ctx.__exit__.return_value = False

    with patch("app.database.engine.connect", return_value=mock_ctx):
        assert check_database_connection() is True
    mock_conn.execute.assert_called_once()


def test_check_database_connection_returns_false_on_sqlalchemy_error():
    with patch(
        "app.database.engine.connect",
        side_effect=OperationalError("SELECT 1", {}, Exception("connection refused")),
    ):
        assert check_database_connection() is False


def test_health_returns_200_when_database_is_reachable():
    client = TestClient(app)
    with patch("app.routes.health.check_database_connection", return_value=True):
        response = client.get("/api/health")

    assert response.status_code == 200
    assert response.json() == {"status": "ok", "database": "connected"}


def test_health_returns_503_without_leaking_secrets_when_db_unreachable():
    client = TestClient(app)
    with patch("app.routes.health.check_database_connection", return_value=False):
        response = client.get("/api/health")

    assert response.status_code == 503
    body = response.json()
    assert body == {"status": "degraded", "database": "unreachable"}
    assert "postgresql" not in str(body).lower()


def test_live_postgresql_connection_and_health_endpoint():
    assert engine.url.database == "evently_test"
    assert check_database_connection() is True

    client = TestClient(app)
    response = client.get("/api/health")

    assert response.status_code == 200
    assert response.json() == {"status": "ok", "database": "connected"}


def test_unhandled_exception_does_not_leak_stack_trace_or_secrets():
    from app.main import create_app

    prod_app = create_app()

    @prod_app.get("/_boom")
    def boom():
        raise RuntimeError("postgresql://secret_password_leaked")

    client = TestClient(prod_app, raise_server_exceptions=False)
    res = client.get("/_boom")
    assert res.status_code == 500
    assert res.json() == {"detail": "Internal server error"}
    assert "secret_password_leaked" not in res.text


def test_database_url_normalizes_render_postgres_schemes(monkeypatch):
    monkeypatch.setenv("JWT_SECRET_KEY", "super-secret-value")

    monkeypatch.setenv("DATABASE_URL", "postgres://user:pass@dpg-host/evently")
    assert (
        Settings().database_url
        == "postgresql+psycopg://user:pass@dpg-host/evently"
    )

    monkeypatch.setenv("DATABASE_URL", "postgresql://user:pass@dpg-host/evently?sslmode=require")
    assert (
        Settings().database_url
        == "postgresql+psycopg://user:pass@dpg-host/evently?sslmode=require"
    )


def test_cors_allows_vercel_origin_and_optional_preview_regex(monkeypatch):
    from app.main import create_app

    monkeypatch.setenv("FRONTEND_ORIGIN", "https://evently.vercel.app")
    monkeypatch.setenv("FRONTEND_ORIGIN_REGEX", r"https://evently-.*\.vercel\.app")
    client = TestClient(create_app())

    prod_preflight = client.options(
        "/api/health",
        headers={
            "Origin": "https://evently.vercel.app",
            "Access-Control-Request-Method": "GET",
        },
    )
    assert prod_preflight.status_code == 200
    assert prod_preflight.headers.get("access-control-allow-origin") == "https://evently.vercel.app"

    preview_preflight = client.options(
        "/api/health",
        headers={
            "Origin": "https://evently-pr-42.vercel.app",
            "Access-Control-Request-Method": "GET",
        },
    )
    assert preview_preflight.status_code == 200
    assert (
        preview_preflight.headers.get("access-control-allow-origin")
        == "https://evently-pr-42.vercel.app"
    )

    blocked_preflight = client.options(
        "/api/health",
        headers={
            "Origin": "https://evil.example.com",
            "Access-Control-Request-Method": "GET",
        },
    )
    assert blocked_preflight.headers.get("access-control-allow-origin") is None

