"""
User Profile ORM Model for CampusBoard.

Stores student and admin profile metadata synchronized with Supabase Auth
user UUIDs, including department, batch, bio, avatar URL, and onboarding state.
"""

import uuid

from sqlalchemy import Boolean, CheckConstraint, String, Text, Uuid
from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base, TimestampMixin

# Allowed user roles enforced at both application and database layers
VALID_ROLES = ("student", "admin")


# ORM model representing an authenticated campus student or administrator
class Profile(TimestampMixin, Base):
    __tablename__ = "profiles"
    __table_args__ = (CheckConstraint("role IN ('student', 'admin')", name="ck_profiles_role"),)

    # Primary key mirroring Supabase auth.users.id UUID
    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True)

    # Unique university or personal email address from Supabase Auth
    email: Mapped[str] = mapped_column(String(255), unique=True, nullable=False, index=True)

    # Display name shown on posts, comments, chat, and profile pages
    full_name: Mapped[str] = mapped_column(String(120), nullable=False)

    # Academic department (required during first-login onboarding)
    department: Mapped[str | None] = mapped_column(String(80), nullable=True, index=True)

    # Optional graduation batch or intake label (e.g., "Batch 2024")
    batch: Mapped[str | None] = mapped_column(String(30), nullable=True)

    # Optional short profile biography
    bio: Mapped[str | None] = mapped_column(Text, nullable=True)

    # Public URL of profile picture stored in Supabase Storage avatars bucket
    avatar_url: Mapped[str | None] = mapped_column(Text, nullable=True)

    # Authorization role ("student" or "admin")
    role: Mapped[str] = mapped_column(String(20), nullable=False, default="student")

    # Flag indicating whether the user completed first-login onboarding
    onboarding_completed: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
