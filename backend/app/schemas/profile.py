"""
Profile Pydantic v2 Request and Response Schemas.

Defines typed payloads for fetching the authenticated user's profile, updating
onboarding/profile fields, and rendering public student profile pages.
"""

import uuid
from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field, field_validator


# Lightweight post summary embedded on a user's public or personal profile
class ProfilePostSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    board_type: str
    title: str
    category: str
    department: str
    is_solved: bool
    is_pinned: bool
    vote_score: int
    comment_count: int
    created_at: datetime


# Lightweight comment summary embedded on a user's profile
class ProfileCommentSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    post_id: uuid.UUID
    parent_id: uuid.UUID | None
    body: str
    created_at: datetime


# Full profile response returned only to the authenticated owner (/profiles/me)
class ProfileResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    email: str
    full_name: str
    department: str | None
    batch: str | None
    bio: str | None
    avatar_url: str | None
    role: str
    onboarding_completed: bool
    created_at: datetime
    updated_at: datetime


# Validated payload for updating the authenticated user's own profile
class ProfileUpdateRequest(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)

    full_name: str | None = Field(default=None, min_length=2, max_length=120)
    department: str | None = Field(default=None, min_length=2, max_length=80)
    batch: str | None = Field(default=None, max_length=30)
    bio: str | None = Field(default=None, max_length=300)
    avatar_url: str | None = Field(default=None, max_length=500)
    onboarding_completed: bool | None = None

    # Trim whitespace from optional string fields and reject blank names/departments
    @field_validator("full_name", "department", "batch", "bio")
    @classmethod
    def strip_text_fields(cls, value: str | None) -> str | None:
        if value is None:
            return None
        stripped = value.strip()
        return stripped if stripped else None

    # Validate that avatar_url uses HTTPS when provided
    @field_validator("avatar_url")
    @classmethod
    def validate_avatar_url(cls, value: str | None) -> str | None:
        if value is None or not value.strip():
            return None
        cleaned = value.strip()
        if not cleaned.startswith("https://"):
            raise ValueError("Avatar URL must use https://")
        return cleaned


# Public profile response shown when clicking a student's name or avatar
class PublicProfileResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    full_name: str
    department: str | None
    batch: str | None
    bio: str | None
    avatar_url: str | None
    role: str
    created_at: datetime
    posts: list[ProfilePostSummary] = Field(default_factory=list)
    comments: list[ProfileCommentSummary] = Field(default_factory=list)
