from fastapi import APIRouter, status
from fastapi.responses import JSONResponse

from app.database import check_database_connection

router = APIRouter(tags=["health"])


@router.get("/health")
@router.get("/api/health")
def health_check():
    if check_database_connection():
        return {"status": "ok", "database": "connected"}
    return JSONResponse(
        status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
        content={"status": "degraded", "database": "unreachable"},
    )
