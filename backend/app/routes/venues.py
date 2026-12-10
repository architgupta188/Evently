from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database import get_db
from app.schemas.venue import VenueResponse
from app.services import venue_service

router = APIRouter(prefix="/api/venues", tags=["venues"])


@router.get("", response_model=list[VenueResponse])
def list_venues(db: Session = Depends(get_db)):
    return venue_service.list_venues(db)
