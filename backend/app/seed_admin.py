import sys

from sqlalchemy.orm import Session

from app.core.config import Settings
from app.database import SessionLocal
from app.models.user import User
from app.services.auth_service import seed_admin_user


def run_seed_admin(db: Session) -> User:
    settings = Settings()
    email = (settings.admin_email or "").strip()
    password = settings.admin_password or ""
    if not email or not password:
        raise ValueError("ADMIN_EMAIL and ADMIN_PASSWORD environment variables are required")

    return seed_admin_user(
        db,
        name=settings.admin_name,
        email=email,
        password=password,
    )


def main() -> int:
    db = SessionLocal()
    try:
        admin = run_seed_admin(db)
    except ValueError as exc:
        print(f"Error seeding admin user: {exc}", file=sys.stderr)
        return 1
    finally:
        db.close()

    print(f"Admin user ready: {admin.email} (id={admin.id})")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
