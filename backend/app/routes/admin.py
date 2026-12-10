from fastapi import APIRouter, Depends
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies import require_admin
from app.models.booking import Booking
from app.models.event import Event
from app.models.user import User

router = APIRouter(prefix="/api/admin", tags=["admin"])


@router.get("/dashboard")
def get_admin_dashboard(
    _: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    total_events = db.scalar(select(func.count(Event.id))) or 0
    total_bookings = (
        db.scalar(select(func.count(Booking.id)).where(Booking.status == "confirmed"))
        or 0
    )
    available_seats = db.scalar(select(func.coalesce(func.sum(Event.available_seats), 0))) or 0

    return {
        "total_events": int(total_events),
        "total_bookings": int(total_bookings),
        "available_seats": int(available_seats),
    }
