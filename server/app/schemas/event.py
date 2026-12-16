"""
Upcoming Events and RSVP Pydantic v2 Request and Response Schemas.

Defines strictly validated input payloads for campus event creation/editing and
typed response models for event listings and student RSVP toggles.
"""

import uuid
from datetime import UTC, datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator

# Supported time-scope filters for the Upcoming Events board
EventScope = Literal["upcoming", "past"]


# Normalize incoming timestamps to timezone-aware UTC
def _normalize_utc(value: datetime) -> datetime:
    if value.tzinfo is None:
        return value.replace(tzinfo=UTC)
    return value.astimezone(UTC)


# Validated payload for creating a campus event (any authenticated user)
class EventCreateRequest(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)

    title: str = Field(min_length=3, max_length=200)
    description: str = Field(min_length=5, max_length=4000)
    location: str = Field(min_length=2, max_length=200)
    organizer: str = Field(min_length=2, max_length=120)
    starts_at: datetime
    ends_at: datetime | None = None

    # Ensure starts_at and ends_at are normalized to UTC
    @field_validator("starts_at", "ends_at")
    @classmethod
    def ensure_utc(cls, value: datetime | None) -> datetime | None:
        return _normalize_utc(value) if value is not None else None

    # Ensure ends_at is strictly after starts_at when provided
    @model_validator(mode="after")
    def validate_time_range(self) -> "EventCreateRequest":
        if self.ends_at is not None and self.ends_at <= self.starts_at:
            raise ValueError("Event end time must be after start time.")
        return self


# Validated partial-update payload for editing a campus event (Creator or Admin)
class EventUpdateRequest(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)

    title: str | None = Field(default=None, min_length=3, max_length=200)
    description: str | None = Field(default=None, min_length=5, max_length=4000)
    location: str | None = Field(default=None, min_length=2, max_length=200)
    organizer: str | None = Field(default=None, min_length=2, max_length=120)
    starts_at: datetime | None = None
    ends_at: datetime | None = None

    # Ensure updated timestamps are normalized to UTC
    @field_validator("starts_at", "ends_at")
    @classmethod
    def ensure_utc(cls, value: datetime | None) -> datetime | None:
        return _normalize_utc(value) if value is not None else None


# Serialized event card returned by listing and CRUD endpoints
class EventResponse(BaseModel):
    id: uuid.UUID
    created_by: uuid.UUID | None
    title: str
    description: str
    location: str
    organizer: str
    starts_at: datetime
    ends_at: datetime | None
    rsvp_count: int
    is_rsvped: bool = False
    created_at: datetime


# Paginated response wrapper for Upcoming Events listings
class PaginatedEventsResponse(BaseModel):
    items: list[EventResponse]
    total: int
    page: int
    limit: int
    total_pages: int
    has_next: bool


# Updated RSVP state returned after toggling attendance on an event
class EventRsvpResponse(BaseModel):
    event_id: uuid.UUID
    rsvp_count: int
    is_rsvped: bool
