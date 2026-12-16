"""
Real-Time Chat Channel and Message ORM Models for CampusBoard.

Stores preset campus chat channels (#general, #academics, #campus-life, #help)
and moderated messages subject to the 100-message rolling retention policy.
"""

import uuid
from datetime import UTC, datetime

from sqlalchemy import DateTime, ForeignKey, Index, String, Text, Uuid, func
from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base

# Maximum number of messages retained per chat channel
CHAT_MAX_MESSAGES_PER_CHANNEL = 100

# Preset campus chat channels seeded during initial database migration
PRESET_CHAT_CHANNELS = (
    ("general", "General", "Campus-wide student lounge and announcements"),
    ("academics", "Academics", "Coursework, exams, notes, and study groups"),
    ("campus-life", "Campus Life", "Clubs, hostels, sports, and daily campus buzz"),
    ("help", "Help Desk", "Quick peer support and campus questions"),
)


# ORM model representing a preset campus live chat channel
class ChatChannel(Base):
    __tablename__ = "chat_channels"

    # Unique channel identifier
    id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4
    )

    # URL-safe channel slug (e.g., "general", "academics")
    slug: Mapped[str] = mapped_column(String(50), unique=True, nullable=False, index=True)

    # Human-readable channel name
    name: Mapped[str] = mapped_column(String(80), nullable=False)

    # Short channel topic description
    description: Mapped[str] = mapped_column(String(255), nullable=False)


# ORM model representing a moderated live chat message
class ChatMessage(Base):
    __tablename__ = "chat_messages"
    __table_args__ = (Index("ix_chat_messages_channel_created", "channel_id", "created_at"),)

    # Unique message identifier
    id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4
    )

    # Target chat channel identifier
    channel_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("chat_channels.id", ondelete="CASCADE"),
        nullable=False,
    )

    # Sender profile identifier
    sender_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("profiles.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )

    # Moderated plain-text message content
    content: Mapped[str] = mapped_column(Text, nullable=False)

    # Timestamp when the message was sent
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(UTC),
        server_default=func.now(),
        nullable=False,
    )
