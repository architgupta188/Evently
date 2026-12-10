from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.core.config import get_settings
from app.routes import admin, auth, bookings, events, health


def create_app() -> FastAPI:
    settings = get_settings()
    docs_enabled = settings.app_env != "production"

    application = FastAPI(
        title="Evently API",
        version="0.1.0",
        docs_url="/docs" if docs_enabled else None,
        redoc_url="/redoc" if docs_enabled else None,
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
    application.include_router(events.router)
    application.include_router(bookings.router)
    application.include_router(admin.router)
    return application


app = create_app()
