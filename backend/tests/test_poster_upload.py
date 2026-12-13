from datetime import UTC, datetime, timedelta
from io import BytesIO
import uuid

from fastapi.testclient import TestClient

from app.core.config import Settings
from app.core.storage import get_storage_adapter
from app.main import create_app

VALID_PNG_BYTES = (
    b"\x89PNG\r\n\x1a\n"
    b"\x00\x00\x00\rIHDR\x00\x00\x00\x01\x00\x00\x00\x01\x08\x06\x00\x00\x00\x1f\x15c4"
    b"\x00\x00\x00\nIDATx\x9cc\x00\x01\x00\x00\x05\x00\x01\r\n-\xb4"
    b"\x00\x00\x00\x00IEND\xaeB`\x82"
)


def _create_sample_event(client, admin_headers) -> dict:
    res = client.post(
        "/api/events",
        json={
            "event_code": f"POSTER-{uuid.uuid4().hex[:6]}",
            "name": "Poster Test Concert",
            "venue": "Jaipur Arena",
            "category": "Concert",
            "starts_at": (datetime.now(UTC) + timedelta(days=5)).isoformat(),
            "ticket_price": 999.00,
            "available_seats": 100,
        },
        headers=admin_headers,
    )
    assert res.status_code == 201
    return res.json()


def test_poster_upload_requires_admin(client, user_token_factory, admin_headers):
    event = _create_sample_event(client, admin_headers)
    user_headers = user_token_factory(email="regular@example.com")

    files = {"file": ("poster.png", BytesIO(VALID_PNG_BYTES), "image/png")}
    assert (
        client.post(f"/api/events/{event['id']}/poster", files=files).status_code
        == 401
    )

    files = {"file": ("poster.png", BytesIO(VALID_PNG_BYTES), "image/png")}
    assert (
        client.post(
            f"/api/events/{event['id']}/poster",
            files=files,
            headers=user_headers,
        ).status_code
        == 403
    )


def test_poster_upload_rejects_invalid_type_and_oversized_files(
    client, admin_headers, tmp_path, monkeypatch
):
    monkeypatch.setenv("STORAGE_LOCAL_DIR", str(tmp_path))
    event = _create_sample_event(client, admin_headers)

    bad_file = {"file": ("malware.png", BytesIO(b"not-actually-an-image"), "image/png")}
    bad_res = client.post(
        f"/api/events/{event['id']}/poster",
        files=bad_file,
        headers=admin_headers,
    )
    assert bad_res.status_code == 400

    oversized = b"\x89PNG\r\n\x1a\n" + (b"0" * (5 * 1024 * 1024 + 10))
    big_res = client.post(
        f"/api/events/{event['id']}/poster",
        files={"file": ("huge.png", BytesIO(oversized), "image/png")},
        headers=admin_headers,
    )
    assert big_res.status_code == 413


def test_poster_upload_stores_image_updates_event_and_serves_file(
    client, admin_headers, tmp_path, monkeypatch
):
    monkeypatch.setenv("STORAGE_PROVIDER", "local")
    monkeypatch.setenv("STORAGE_LOCAL_DIR", str(tmp_path))
    event = _create_sample_event(client, admin_headers)

    upload_res = client.post(
        f"/api/events/{event['id']}/poster",
        files={"file": ("concert.png", BytesIO(VALID_PNG_BYTES), "image/png")},
        headers=admin_headers,
    )
    assert upload_res.status_code == 200
    poster_url = upload_res.json()["poster_url"]
    assert poster_url.startswith("/uploads/posters/")
    assert poster_url.endswith(".png")

    fetched_event = client.get(f"/api/events/{event['id']}").json()
    assert fetched_event["poster_url"] == poster_url

    stored_file = tmp_path / poster_url.removeprefix("/uploads/")
    assert stored_file.read_bytes() == VALID_PNG_BYTES

    fresh_client = TestClient(create_app())
    served = fresh_client.get(poster_url)
    assert served.status_code == 200
    assert served.content == VALID_PNG_BYTES


def test_storage_adapter_validates_s3_config():
    s3_missing = Settings(
        database_url="postgresql+psycopg://u:p@localhost:5432/db",
        jwt_secret_key="secret",
        storage_provider="s3",
    )
    try:
        get_storage_adapter(s3_missing)
        assert False, "Expected ValueError for unconfigured S3 storage"
    except ValueError as exc:
        assert "storage_bucket" in str(exc).lower()


def test_s3_storage_adapter_uploads_and_prefers_public_url(monkeypatch):
    import sys
    from types import SimpleNamespace
    from unittest.mock import MagicMock

    mock_s3_client = MagicMock()
    mock_boto3 = SimpleNamespace(client=MagicMock(return_value=mock_s3_client))
    monkeypatch.setitem(sys.modules, "boto3", mock_boto3)

    adapter = get_storage_adapter(
        Settings(
            database_url="postgresql+psycopg://u:p@localhost:5432/db",
            jwt_secret_key="secret",
            storage_provider="s3",
            storage_bucket="evently-posters",
            storage_access_key="ak",
            storage_secret_key="sk",
            storage_endpoint="https://acct.r2.cloudflarestorage.com",
            storage_public_url="https://pub-demo.r2.dev/",
            storage_region="auto",
        )
    )
    url = adapter.save(VALID_PNG_BYTES, extension="png", content_type="image/png")

    mock_boto3.client.assert_called_once_with(
        "s3",
        endpoint_url="https://acct.r2.cloudflarestorage.com",
        region_name="auto",
        aws_access_key_id="ak",
        aws_secret_access_key="sk",
    )
    mock_s3_client.put_object.assert_called_once()
    assert url.startswith("https://pub-demo.r2.dev/posters/")
    assert url.endswith(".png")
