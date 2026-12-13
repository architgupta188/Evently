import asyncio
from contextlib import asynccontextmanager
import logging
import os
from pathlib import Path

from fastapi import FastAPI, Request, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles

from app.core.config import Settings
from app.database import SessionLocal
from app.routes import (
    admin,
    auth,
    bookings,
    events,
    health,
    seat_locks,
    venues,
    waitlist,
)
from app.services import waitlist_service

logger = logging.getLogger(__name__)


async def _expiry_cleanup_worker(interval_seconds: int = 30) -> None:
    """Periodically expire stale seat locks and waitlist windows in PostgreSQL."""
    while True:
        db = SessionLocal()
        try:
            waitlist_service.run_expiry_cleanup_cycle(db)
        except Exception:
            logger.exception("Scheduled seat-lock / waitlist expiry cleanup failed")
            db.rollback()
        finally:
            db.close()
        await asyncio.sleep(max(interval_seconds, 5))


def create_app() -> FastAPI:
    settings = Settings()
    docs_enabled = settings.app_env != "production"

    if (
        settings.app_env == "production"
        and settings.storage_provider.strip().lower() == "local"
    ):
        logger.warning(
            "STORAGE_PROVIDER=local in production uses ephemeral filesystem storage; configure STORAGE_PROVIDER=s3 for durable poster persistence"
        )

    @asynccontextmanager
    async def lifespan(_app: FastAPI):
        cleanup_task: asyncio.Task[None] | None = None
        if settings.app_env != "test" and not os.getenv("PYTEST_CURRENT_TEST"):
            cleanup_task = asyncio.create_task(
                _expiry_cleanup_worker(settings.expiry_cleanup_interval_seconds)
            )
        try:
            yield
        finally:
            if cleanup_task is not None:
                cleanup_task.cancel()
                try:
                    await cleanup_task
                except asyncio.CancelledError:
                    pass

    application = FastAPI(
        title="Evently API",
        version="0.1.0",
        docs_url="/docs" if docs_enabled else None,
        redoc_url="/redoc" if docs_enabled else None,
        lifespan=lifespan,
    )

    @application.exception_handler(Exception)
    async def unhandled_exception_handler(
        request: Request, exc: Exception
    ) -> JSONResponse:
        logger.exception("Unhandled error on %s %s", request.method, request.url.path)
        return JSONResponse(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            content={"detail": "Internal server error"},
        )

    application.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origins,
        allow_origin_regex=settings.frontend_origin_regex,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    application.include_router(health.router)
    application.include_router(auth.router)
    application.include_router(venues.router)
    application.include_router(events.router)
    application.include_router(seat_locks.router)
    application.include_router(waitlist.router)
    application.include_router(bookings.router)
    application.include_router(admin.router)

    if settings.storage_provider.strip().lower() == "local":
        upload_dir = Path(settings.storage_local_dir)
        upload_dir.mkdir(parents=True, exist_ok=True)
        application.mount(
            "/uploads",
            StaticFiles(directory=str(upload_dir)),
            name="uploads",
        )

    return application


app = create_app()
