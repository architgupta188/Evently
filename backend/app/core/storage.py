from pathlib import Path
from typing import Protocol
import uuid

from app.core.config import Settings
from app.core.exceptions import BusinessRuleError, PayloadTooLargeError

MAX_POSTER_BYTES = 5 * 1024 * 1024

ALLOWED_IMAGE_TYPES = {
    "image/png": "png",
    "image/jpeg": "jpg",
    "image/webp": "webp",
}


def validate_poster_image(data: bytes, content_type: str | None) -> tuple[str, str]:
    if not data:
        raise BusinessRuleError("Uploaded file is empty")
    if len(data) > MAX_POSTER_BYTES:
        raise PayloadTooLargeError("Poster image must be 5 MB or smaller")

    detected: tuple[str, str] | None = None
    if data.startswith(b"\x89PNG\r\n\x1a\n"):
        detected = ("png", "image/png")
    elif data.startswith(b"\xff\xd8\xff"):
        detected = ("jpg", "image/jpeg")
    elif len(data) >= 12 and data[:4] == b"RIFF" and data[8:12] == b"WEBP":
        detected = ("webp", "image/webp")

    if detected is None:
        raise BusinessRuleError("Poster must be a valid PNG, JPEG, or WebP image")

    ext, mime = detected
    if content_type and content_type.lower() not in ALLOWED_IMAGE_TYPES:
        raise BusinessRuleError("Unsupported image content type")
    return ext, mime


class StorageAdapter(Protocol):
    def save(self, data: bytes, *, extension: str, content_type: str) -> str: ...


class LocalStorageAdapter:
    def __init__(self, base_dir: Path, public_prefix: str = "/uploads") -> None:
        self.base_dir = base_dir
        self.public_prefix = public_prefix.rstrip("/")

    def save(self, data: bytes, *, extension: str, content_type: str) -> str:
        posters_dir = self.base_dir / "posters"
        posters_dir.mkdir(parents=True, exist_ok=True)
        filename = f"{uuid.uuid4().hex}.{extension}"
        target = posters_dir / filename
        target.write_bytes(data)
        return f"{self.public_prefix}/posters/{filename}"


class S3StorageAdapter:
    def __init__(
        self,
        *,
        bucket: str,
        access_key: str,
        secret_key: str,
        endpoint: str | None = None,
        public_url: str | None = None,
        region: str | None = None,
    ) -> None:
        self.bucket = bucket
        self.access_key = access_key
        self.secret_key = secret_key
        self.endpoint = endpoint
        self.public_url = public_url
        self.region = region

    def save(self, data: bytes, *, extension: str, content_type: str) -> str:
        import boto3  # type: ignore[import-not-found]

        key = f"posters/{uuid.uuid4().hex}.{extension}"
        client = boto3.client(
            "s3",
            endpoint_url=self.endpoint or None,
            region_name=self.region or None,
            aws_access_key_id=self.access_key,
            aws_secret_access_key=self.secret_key,
        )
        client.put_object(
            Bucket=self.bucket,
            Key=key,
            Body=data,
            ContentType=content_type,
        )
        if self.public_url:
            return f"{self.public_url.rstrip('/')}/{key}"
        if self.endpoint:
            return f"{self.endpoint.rstrip('/')}/{self.bucket}/{key}"
        return f"https://{self.bucket}.s3.amazonaws.com/{key}"


def get_storage_adapter(settings: Settings | None = None) -> StorageAdapter:
    cfg = settings or Settings()
    provider = cfg.storage_provider.strip().lower()
    if provider == "local":
        return LocalStorageAdapter(Path(cfg.storage_local_dir))
    if provider == "s3":
        if not cfg.storage_bucket or not cfg.storage_access_key or not cfg.storage_secret_key:
            raise ValueError(
                "STORAGE_BUCKET, STORAGE_ACCESS_KEY, and STORAGE_SECRET_KEY are required for S3 storage"
            )
        return S3StorageAdapter(
            bucket=cfg.storage_bucket,
            access_key=cfg.storage_access_key,
            secret_key=cfg.storage_secret_key,
            endpoint=cfg.storage_endpoint,
            public_url=cfg.storage_public_url,
            region=cfg.storage_region,
        )
    raise ValueError(f"Unsupported STORAGE_PROVIDER: {cfg.storage_provider}")
