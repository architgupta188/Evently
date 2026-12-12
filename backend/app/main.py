import logging
from pathlib import Path

from fastapi import FastAPI, Request, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles

from app.core.config import Settings
from app.routes import admin, auth, bookings, events, health, seat_locks, venues

logger = logging.getLogger(__name__)


def create_app() -> FastAPI:
    settings = Settings()
    docs_enabled = settings.app_env != "production"

    application = FastAPI(
        title="Evently API",
        version="0.1.0",
        docs_url="/docs" if docs_enabled else None,
        redoc_url="/redoc" if docs_enabled else None,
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
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    application.include_router(health.router)
    application.include_router(auth.router)
    application.include_router(venues.router)
    application.include_router(events.router)
    application.include_router(seat_locks.router)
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
