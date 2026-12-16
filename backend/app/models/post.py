"""
Post and PostVote ORM Models for CampusBoard.

Defines text-only campus posts (Discussion Feed and Complain Board), optional
anonymous complaints, solved/pinned flags, and per-user upvote/downvote records.
"""

import uuid
from datetime import UTC, datetime

from sqlalchemy import (
    Boolean,
    CheckConstraint,
    DateTime,
    ForeignKey,
    Index,
    Integer,
    SmallInteger,
    String,
    Text,
    Uuid,
    func,
)
from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base, TimestampMixin

# Supported board types for campus posts
VALID_BOARD_TYPES = ("discussion", "complaint")

# Supported problem and discussion categories
VALID_CATEGORIES = ("academic", "hostel", "transport", "it", "campus_life", "general")


# ORM model representing a text-only discussion post or complaint
class Post(TimestampMixin, Base):
    __tablename__ = "posts"
    __table_args__ = (
        CheckConstraint("board_type IN ('discussion', 'complaint')", name="ck_posts_board_type"),
        Index("ix_posts_board_pinned_created", "board_type", "is_pinned", "created_at"),
        Index("ix_posts_dept_created", "department", "created_at"),
        Index("ix_posts_category_solved", "category", "is_solved"),
    )

    # Unique post identifier
    id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4
    )

    # Author profile ID (masked in API responses when is_anonymous is True)
    author_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("profiles.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )

    # Target board ("discussion" or "complaint")
    board_type: Mapped[str] = mapped_column(String(20), nullable=False, default="discussion")

    # Concise post headline
    title: Mapped[str] = mapped_column(String(200), nullable=False)

    # Plain-text post body (no post image uploads)
    body: Mapped[str] = mapped_column(Text, nullable=False)

    # Topic category tag for feed filtering
    category: Mapped[str] = mapped_column(String(50), nullable=False, default="general")

    # Target or author department for feed filtering
    department: Mapped[str] = mapped_column(String(80), nullable=False)

    # Optional anonymity flag (allowed only for complaints)
    is_anonymous: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)

    # Resolution status toggled by post author or admin
    is_solved: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)

    # Announcement pin flag toggled strictly by admins
    is_pinned: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)

    # Denormalized net vote score (upvotes minus downvotes)
    vote_score: Mapped[int] = mapped_column(Integer, nullable=False, default=0)

    # Denormalized count of comments on this post
    comment_count: Mapped[int] = mapped_column(Integer, nullable=False, default=0)


# ORM model storing a single user's upvote (+1) or downvote (-1) on a post
class PostVote(Base):
    __tablename__ = "post_votes"
    __table_args__ = (CheckConstraint("value IN (-1, 1)", name="ck_post_votes_value"),)

    # Target post primary key component
    post_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("posts.id", ondelete="CASCADE"),
        primary_key=True,
    )

    # Voting user primary key component
    user_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("profiles.id", ondelete="CASCADE"),
        primary_key=True,
    )

    # Vote direction (+1 for upvote, -1 for downvote)
    value: Mapped[int] = mapped_column(SmallInteger, nullable=False)

    # Timestamp when the vote was cast
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(UTC),
        server_default=func.now(),
        nullable=False,
    )
