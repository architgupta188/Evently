import uuid
from datetime import datetime

from sqlalchemy import (
    Boolean,
    CheckConstraint,
    DateTime,
    ForeignKey,
    Index,
    Integer,
    String,
    Text,
    Uuid,
    func,
    text,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


class WaitlistEntry(Base):
    __tablename__ = "waitlist_entries"
    __table_args__ = (
        CheckConstraint(
            "ticket_quantity >= 1 AND ticket_quantity <= 4",
            name="waitlist_quantity_bounds",
        ),
        CheckConstraint(
            "status IN ('waiting', 'notified', 'fulfilled', 'cancelled', 'expired')",
            name="waitlist_status_valid",
        ),
        Index(
            "uq_waitlist_active_section",
            "user_id",
            "event_id",
            "preferred_section_id",
            unique=True,
            postgresql_where=text(
                "status IN ('waiting', 'notified') AND preferred_section_id IS NOT NULL"
            ),
        ),
        Index(
            "uq_waitlist_active_any",
            "user_id",
            "event_id",
            unique=True,
            postgresql_where=text(
                "status IN ('waiting', 'notified') AND preferred_section_id IS NULL"
            ),
        ),
        Index("ix_waitlist_event_status", "event_id", "status"),
        Index("ix_waitlist_fifo", "event_id", "status", "created_at"),
        Index("ix_waitlist_user_created", "user_id", "created_at"),
        Index(
            "ix_waitlist_notified_expires",
            "status",
            "expires_at",
            postgresql_where=text("status = 'notified'"),
        ),
    )

    id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4
    )
    event_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("events.id", ondelete="CASCADE"),
        nullable=False,
    )
    user_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
    )
    preferred_section_id: Mapped[uuid.UUID | None] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("seating_sections.id", ondelete="SET NULL"),
        nullable=True,
    )
    ticket_quantity: Mapped[int] = mapped_column(Integer, nullable=False, default=1)
    status: Mapped[str] = mapped_column(String(20), nullable=False, default="waiting")
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        server_default=func.now(),
        onupdate=func.now(),
    )
    notified_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
    expires_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True), nullable=True
    )

    event = relationship("Event")
    user = relationship("User")
    preferred_section = relationship("SeatingSection")


class Notification(Base):
    __tablename__ = "notifications"
    __table_args__ = (
        Index(
            "ix_notifications_user_read_created",
            "user_id",
            "is_read",
            "created_at",
        ),
    )

    id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4
    )
    user_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
    )
    event_id: Mapped[uuid.UUID | None] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("events.id", ondelete="CASCADE"),
        nullable=True,
    )
    waitlist_entry_id: Mapped[uuid.UUID | None] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("waitlist_entries.id", ondelete="SET NULL"),
        nullable=True,
    )
    type: Mapped[str] = mapped_column(
        String(40), nullable=False, default="waitlist_available"
    )
    title: Mapped[str] = mapped_column(String(180), nullable=False)
    message: Mapped[str] = mapped_column(Text, nullable=False)
    is_read: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )

    user = relationship("User")
    event = relationship("Event")
