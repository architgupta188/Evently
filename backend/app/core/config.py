from functools import lru_cache

from pydantic import field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


def normalize_database_url(url: str) -> str:
    """Normalize Render/Heroku postgres:// or postgresql:// URLs for psycopg3."""
    trimmed = url.strip()
    if trimmed.startswith("postgres://"):
        return "postgresql+psycopg://" + trimmed.removeprefix("postgres://")
    if trimmed.startswith("postgresql://"):
        return "postgresql+psycopg://" + trimmed.removeprefix("postgresql://")
    return trimmed


class Settings(BaseSettings):
    """Application settings loaded from environment variables."""

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    database_url: str
    test_database_url: str | None = None
    jwt_secret_key: str
    jwt_algorithm: str = "HS256"
    access_token_expire_minutes: int = 60
    frontend_origin: str = "http://localhost:5173"
    frontend_origin_regex: str | None = None
    storage_provider: str = "local"
    storage_local_dir: str = "uploads"
    storage_bucket: str | None = None
    storage_access_key: str | None = None
    storage_secret_key: str | None = None
    storage_endpoint: str | None = None
    storage_public_url: str | None = None
    storage_region: str | None = None
    app_env: str = "development"
    admin_name: str = "Evently Admin"
    admin_email: str | None = None
    admin_password: str | None = None
    seat_lock_seconds: int = 300
    waitlist_notification_minutes: int = 15
    expiry_cleanup_interval_seconds: int = 30

    @field_validator("database_url", "test_database_url", mode="before")
    @classmethod
    def _normalize_db_urls(cls, value: str | None) -> str | None:
        if value is None:
            return None
        if isinstance(value, str):
            stripped = value.strip()
            return normalize_database_url(stripped) if stripped else None
        return value

    @field_validator("frontend_origin_regex", "storage_public_url", "storage_endpoint", "storage_region", mode="before")
    @classmethod
    def _empty_to_none(cls, value: str | None) -> str | None:
        if isinstance(value, str):
            stripped = value.strip()
            return stripped or None
        return value

    @property
    def cors_origins(self) -> list[str]:
        return [
            origin.strip().rstrip("/")
            for origin in self.frontend_origin.split(",")
            if origin.strip()
        ]


@lru_cache
def get_settings() -> Settings:
    return Settings()
