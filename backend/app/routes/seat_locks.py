import uuid

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.core.exceptions import (
    AuthorizationError,
    BusinessRuleError,
    ConflictError,
    NotFoundError,
)
from app.database import get_db
from app.dependencies import get_current_user
from app.models.user import User
from app.schemas.seat_lock import (
    SeatLockCreate,
    SeatLockReleaseResponse,
    SeatLockResponse,
)
from app.services import seat_lock_service, waitlist_service

router = APIRouter(tags=["seat-locks"])


@router.post(
    "/api/events/{event_id}/seat-locks",
    response_model=SeatLockResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_event_seat_lock(
    event_id: uuid.UUID,
    payload: SeatLockCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    try:
        return seat_lock_service.acquire_seat_lock(
            db,
            user_id=current_user.id,
            event_id=event_id,
            seat_ids=payload.seat_ids,
        )
    except NotFoundError as exc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail=str(exc)
        ) from exc
    except ConflictError as exc:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT, detail=str(exc)
        ) from exc
    except BusinessRuleError as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)
        ) from exc


@router.get("/api/seat-locks/me", response_model=list[SeatLockResponse])
def get_my_seat_locks(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return seat_lock_service.list_user_active_locks(db, user_id=current_user.id)


@router.delete("/api/seat-locks/{lock_id}", response_model=SeatLockReleaseResponse)
def release_my_seat_lock(
    lock_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    try:
        event_id, result = seat_lock_service.release_seat_lock(
            db, user_id=current_user.id, lock_id=lock_id
        )
        waitlist_service.process_waitlist_for_event(db, event_id=event_id)
        return result
    except NotFoundError as exc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail=str(exc)
        ) from exc
    except AuthorizationError as exc:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN, detail=str(exc)
        ) from exc
