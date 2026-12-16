"""
Upcoming Events and RSVP ORM Models for CampusBoard.

Stores admin-managed campus events and per-student RSVP attendance records.
"""

import uuid
from datetime import UTC, datetime

from sqlalchemy import DateTime, ForeignKey, Integer, String, Text, Uuid, func
from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base


# ORM model representing an admin-created campus event
class Event(Base):
    __tablename__ = "events"

    # Unique event identifier
    id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4
    )

    # Admin who created the event (nullable if creator account is deleted)
    created_by: Mapped[uuid.UUID | None] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("profiles.id", ondelete="SET NULL"),
        nullable=True,
    )

    # Event title shown on the Upcoming Events board
    title: Mapped[str] = mapped_column(String(200), nullable=False)

    # Detailed event description and agenda
    description: Mapped[str] = mapped_column(Text, nullable=False)

    # Campus venue or online meeting location
    location: Mapped[str] = mapped_column(String(200), nullable=False)

    # Hosting department, club, or university office
    organizer: Mapped[str] = mapped_column(String(120), nullable=False)

    # Event start timestamp in UTC
    starts_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, index=True
    )

    # Optional event end timestamp in UTC
    ends_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)

    # Denormalized count of students who RSVPed
    rsvp_count: Mapped[int] = mapped_column(Integer, nullable=False, default=0)

    # Timestamp when the event record was created
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(UTC),
        server_default=func.now(),
        nullable=False,
    )


# ORM model tracking a student's RSVP for a specific campus event
class EventRsvp(Base):
    __tablename__ = "event_rsvps"

    # Target event primary key component
    event_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("events.id", ondelete="CASCADE"),
        primary_key=True,
    )

    # Attending user primary key component
    user_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("profiles.id", ondelete="CASCADE"),
        primary_key=True,
    )

    # Timestamp when the RSVP was recorded
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(UTC),
        server_default=func.now(),
        nullable=False,
    )
