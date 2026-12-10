from datetime import UTC, datetime, timedelta

import jwt
import pytest
from sqlalchemy import select

from app.core.config import get_settings
from app.models.user import User
from app.seed_admin import main as seed_admin_main
from app.seed_admin import run_seed_admin


def test_register_creates_user_with_hashed_password_and_ignores_role_escalation(
    client, db_session
):
    response = client.post(
        "/api/auth/register",
        json={
            "name": "Asha Rao",
            "email": "Asha@Example.com",
            "password": "StrongPassword123",
            "role": "admin",
        },
    )

    assert response.status_code == 201
    body = response.json()
    assert body["token_type"] == "bearer"
    assert isinstance(body["access_token"], str) and len(body["access_token"]) > 20
    assert body["user"]["email"] == "asha@example.com"
    assert body["user"]["name"] == "Asha Rao"
    assert body["user"]["role"] == "user"

    stored = db_session.scalar(select(User).where(User.email == "asha@example.com"))
    assert stored is not None
    assert stored.role == "user"
    assert stored.password_hash != "StrongPassword123"


def test_register_rejects_duplicate_email_case_insensitively(client):
    payload = {
        "name": "Asha Rao",
        "email": "asha@example.com",
        "password": "StrongPassword123",
    }
    first = client.post("/api/auth/register", json=payload)
    assert first.status_code == 201

    duplicate = client.post(
        "/api/auth/register",
        json={
            "name": "Asha Clone",
            "email": "ASHA@example.com",
            "password": "AnotherPassword123",
        },
    )
    assert duplicate.status_code == 409
    assert "already registered" in duplicate.json()["detail"].lower()


def test_register_rejects_invalid_input(client):
    short_pw = client.post(
        "/api/auth/register",
        json={"name": "Asha", "email": "asha@example.com", "password": "short"},
    )
    assert short_pw.status_code == 422

    bad_email = client.post(
        "/api/auth/register",
        json={"name": "Asha", "email": "not-an-email", "password": "StrongPassword123"},
    )
    assert bad_email.status_code == 422


def test_login_success_and_me_endpoint(client):
    client.post(
        "/api/auth/register",
        json={
            "name": "Vikram Sen",
            "email": "vikram@example.com",
            "password": "StrongPassword123",
        },
    )

    login_res = client.post(
        "/api/auth/login",
        json={"email": "VIKRAM@example.com", "password": "StrongPassword123"},
    )
    assert login_res.status_code == 200
    token = login_res.json()["access_token"]

    me_res = client.get(
        "/api/auth/me",
        headers={"Authorization": f"Bearer {token}"},
    )
    assert me_res.status_code == 200
    assert me_res.json()["email"] == "vikram@example.com"
    assert me_res.json()["role"] == "user"


def test_login_failure_returns_401_for_unknown_or_wrong_password(client):
    client.post(
        "/api/auth/register",
        json={
            "name": "Vikram Sen",
            "email": "vikram@example.com",
            "password": "StrongPassword123",
        },
    )

    wrong_pw = client.post(
        "/api/auth/login",
        json={"email": "vikram@example.com", "password": "WrongPassword999"},
    )
    unknown = client.post(
        "/api/auth/login",
        json={"email": "missing@example.com", "password": "StrongPassword123"},
    )

    assert wrong_pw.status_code == 401
    assert unknown.status_code == 401
    assert wrong_pw.json()["detail"] == unknown.json()["detail"]


def test_protected_auth_route_returns_401_for_missing_invalid_or_expired_token(client):
    missing = client.get("/api/auth/me")
    assert missing.status_code == 401

    invalid = client.get(
        "/api/auth/me",
        headers={"Authorization": "Bearer not-a-jwt"},
    )
    assert invalid.status_code == 401

    settings = get_settings()
    expired_token = jwt.encode(
        {
            "sub": "00000000-0000-0000-0000-000000000001",
            "role": "user",
            "exp": datetime.now(UTC) - timedelta(minutes=5),
        },
        settings.jwt_secret_key,
        algorithm=settings.jwt_algorithm,
    )
    expired = client.get(
        "/api/auth/me",
        headers={"Authorization": f"Bearer {expired_token}"},
    )
    assert expired.status_code == 401


def test_admin_seed_cli_creates_admin_idempotently_and_rejects_missing_config(
    db_session, monkeypatch
):
    monkeypatch.setenv("ADMIN_EMAIL", "")
    monkeypatch.setenv("ADMIN_PASSWORD", "")
    with pytest.raises(ValueError):
        run_seed_admin(db_session)

    monkeypatch.setenv("ADMIN_NAME", "Evently Admin")
    monkeypatch.setenv("ADMIN_EMAIL", "Admin@Evently.io")
    monkeypatch.setenv("ADMIN_PASSWORD", "AdminSecurePass123")

    first = run_seed_admin(db_session)
    assert first.email == "admin@evently.io"
    assert first.role == "admin"

    second = run_seed_admin(db_session)
    assert second.id == first.id
    assert second.role == "admin"


def test_admin_seed_cli_refuses_to_escalate_existing_standard_user(
    client, db_session, monkeypatch
):
    client.post(
        "/api/auth/register",
        json={
            "name": "Regular User",
            "email": "user@evently.io",
            "password": "StrongPassword123",
        },
    )

    monkeypatch.setenv("ADMIN_EMAIL", "user@evently.io")
    monkeypatch.setenv("ADMIN_PASSWORD", "AdminSecurePass123")

    with pytest.raises(ValueError):
        run_seed_admin(db_session)


def test_admin_only_probe_rejects_standard_user_and_allows_seeded_admin(
    client, db_session, monkeypatch
):
    client.post(
        "/api/auth/register",
        json={
            "name": "Normal User",
            "email": "normal@example.com",
            "password": "StrongPassword123",
        },
    )
    user_login = client.post(
        "/api/auth/login",
        json={"email": "normal@example.com", "password": "StrongPassword123"},
    )
    user_token = user_login.json()["access_token"]

    monkeypatch.setenv("ADMIN_EMAIL", "admin@example.com")
    monkeypatch.setenv("ADMIN_PASSWORD", "AdminSecurePass123")
    run_seed_admin(db_session)
    admin_login = client.post(
        "/api/auth/login",
        json={"email": "admin@example.com", "password": "AdminSecurePass123"},
    )
    admin_token = admin_login.json()["access_token"]

    forbidden = client.get(
        "/api/admin/dashboard",
        headers={"Authorization": f"Bearer {user_token}"},
    )
    assert forbidden.status_code == 403

    unauthenticated = client.get("/api/admin/dashboard")
    assert unauthenticated.status_code == 401

    allowed = client.get(
        "/api/admin/dashboard",
        headers={"Authorization": f"Bearer {admin_token}"},
    )
    assert allowed.status_code == 200
    assert set(allowed.json().keys()) == {
        "total_events",
        "total_bookings",
        "available_seats",
    }


def test_seed_admin_cli_main_returns_exit_codes(db_session, monkeypatch):
    monkeypatch.setenv("ADMIN_EMAIL", "")
    monkeypatch.setenv("ADMIN_PASSWORD", "")
    assert seed_admin_main() == 1

    monkeypatch.setenv("ADMIN_EMAIL", "cli-admin@evently.io")
    monkeypatch.setenv("ADMIN_PASSWORD", "AdminSecurePass123")
    assert seed_admin_main() == 0
    assert db_session.scalar(select(User).where(User.email == "cli-admin@evently.io")) is not None
