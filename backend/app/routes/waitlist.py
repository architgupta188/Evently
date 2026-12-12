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
from app.schemas.waitlist import (
    NotificationResponse,
    WaitlistCancelResponse,
    WaitlistEntryResponse,
    WaitlistJoinRequest,
)
from app.services import waitlist_service

router = APIRouter(tags=["waitlist"])


@router.post(
    "/api/events/{event_id}/waitlist",
    response_model=WaitlistEntryResponse,
    status_code=status.HTTP_201_CREATED,
)
def join_event_waitlist(
    event_id: uuid.UUID,
    payload: WaitlistJoinRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    try:
        return waitlist_service.join_waitlist(
            db,
            user_id=current_user.id,
            event_id=event_id,
            preferred_section=payload.preferred_section,
            preferred_section_id=payload.preferred_section_id,
            ticket_quantity=payload.ticket_quantity,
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


@router.get("/api/waitlist/me", response_model=list[WaitlistEntryResponse])
def get_my_waitlist(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return waitlist_service.list_my_waitlist(db, user_id=current_user.id)


@router.get("/api/waitlist/{entry_id}", response_model=WaitlistEntryResponse)
def get_waitlist_entry(
    entry_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    try:
        return waitlist_service.get_waitlist_entry(
            db, user_id=current_user.id, entry_id=entry_id
        )
    except NotFoundError as exc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail=str(exc)
        ) from exc
    except AuthorizationError as exc:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN, detail=str(exc)
        ) from exc


@router.delete("/api/waitlist/{entry_id}", response_model=WaitlistCancelResponse)
def cancel_my_waitlist_entry(
    entry_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    try:
        return waitlist_service.cancel_waitlist_entry(
            db, user_id=current_user.id, entry_id=entry_id
        )
    except NotFoundError as exc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail=str(exc)
        ) from exc
    except AuthorizationError as exc:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN, detail=str(exc)
        ) from exc
    except ConflictError as exc:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT, detail=str(exc)
        ) from exc


@router.get("/api/notifications/me", response_model=list[NotificationResponse])
def get_my_notifications(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return waitlist_service.list_user_notifications(db, user_id=current_user.id)


@router.patch(
    "/api/notifications/{notification_id}/read",
    response_model=NotificationResponse,
)
def read_notification(
    notification_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    try:
        return waitlist_service.mark_notification_read(
            db, user_id=current_user.id, notification_id=notification_id
        )
    except NotFoundError as exc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail=str(exc)
        ) from exc
    except AuthorizationError as exc:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN, detail=str(exc)
        ) from exc
