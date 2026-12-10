from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.exceptions import AuthenticationError, ConflictError
from app.core.security import DUMMY_HASH, hash_password, verify_password
from app.models.user import User


def register_user(
    db: Session,
    *,
    name: str,
    email: str,
    password: str,
) -> User:
    normalized_email = email.strip().lower()
    existing = db.scalar(select(User).where(User.email == normalized_email))
    if existing is not None:
        raise ConflictError("Email is already registered")

    user = User(
        name=name.strip(),
        email=normalized_email,
        password_hash=hash_password(password),
        role="user",
    )
    db.add(user)
    try:
        db.commit()
    except IntegrityError as exc:
        db.rollback()
        raise ConflictError("Email is already registered") from exc

    db.refresh(user)
    return user


def authenticate_user(
    db: Session,
    *,
    email: str,
    password: str,
) -> User:
    normalized_email = email.strip().lower()
    user = db.scalar(select(User).where(User.email == normalized_email))
    if user is None:
        verify_password(password, DUMMY_HASH)
        raise AuthenticationError("Invalid email or password")

    if not verify_password(password, user.password_hash):
        raise AuthenticationError("Invalid email or password")

    return user


def seed_admin_user(
    db: Session,
    *,
    name: str,
    email: str,
    password: str,
) -> User:
    normalized_email = email.strip().lower()
    cleaned_name = name.strip() or "Evently Admin"
    if not normalized_email:
        raise ValueError("ADMIN_EMAIL is required")
    if len(password) < 8:
        raise ValueError("ADMIN_PASSWORD must be at least 8 characters")

    existing = db.scalar(select(User).where(User.email == normalized_email))
    if existing is not None:
        if existing.role != "admin":
            raise ValueError(
                "Cannot promote an existing standard user via admin seed CLI"
            )
        return existing

    admin = User(
        name=cleaned_name,
        email=normalized_email,
        password_hash=hash_password(password),
        role="admin",
    )
    db.add(admin)
    db.commit()
    db.refresh(admin)
    return admin
