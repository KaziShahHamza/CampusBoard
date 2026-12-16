"""
Upcoming Events and Student RSVP REST Router for CampusBoard.

Provides authenticated event listing (upcoming/past), open event creation for
any authenticated user, creator-or-admin event update/deletion, and student
RSVP toggling with exact count syncing.
"""

import math
import uuid
from datetime import UTC, datetime

from fastapi import APIRouter, Depends, HTTPException, Query, Request, Response, status
from sqlalchemy import asc, desc, func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.rate_limit import limiter
from app.core.security import get_current_user
from app.models.event import Event, EventRsvp
from app.models.profile import Profile
from app.schemas.event import (
    EventCreateRequest,
    EventResponse,
    EventRsvpResponse,
    EventScope,
    EventUpdateRequest,
    PaginatedEventsResponse,
)

# Events API router mounted under /api/v1/events
router = APIRouter(prefix="/events", tags=["Events"])


# Normalize a possibly naive datetime (e.g. SQLite) to timezone-aware UTC
def _as_utc(value: datetime) -> datetime:
    if value.tzinfo is None:
        return value.replace(tzinfo=UTC)
    return value.astimezone(UTC)


# Load an Event by UUID or raise HTTP 404 when not found
async def _get_event_or_404(db: AsyncSession, event_id: uuid.UUID) -> Event:
    result = await db.execute(select(Event).where(Event.id == event_id))
    event = result.scalar_one_or_none()
    if event is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Event not found.",
        )
    return event


# Build a typed EventResponse with the caller's RSVP state attached
def _to_event_response(event: Event, is_rsvped: bool) -> EventResponse:
    return EventResponse(
        id=event.id,
        created_by=event.created_by,
        title=event.title,
        description=event.description,
        location=event.location,
        organizer=event.organizer,
        starts_at=event.starts_at,
        ends_at=event.ends_at,
        rsvp_count=event.rsvp_count,
        is_rsvped=is_rsvped,
        created_at=event.created_at,
    )


# List paginated upcoming or past campus events with caller RSVP flags
@router.get("", response_model=PaginatedEventsResponse)
async def list_events(
    scope: EventScope = Query(default="upcoming"),
    page: int = Query(default=1, ge=1),
    limit: int = Query(default=20, ge=1, le=50),
    current_user: Profile = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> PaginatedEventsResponse:
    now_utc = datetime.now(UTC)

    # Filter and sort chronologically based on upcoming vs. past scope
    if scope == "past":
        condition = Event.starts_at < now_utc
        order_clause = desc(Event.starts_at)
    else:
        condition = Event.starts_at >= now_utc
        order_clause = asc(Event.starts_at)

    total = int((await db.execute(select(func.count(Event.id)).where(condition))).scalar_one())

    offset = (page - 1) * limit
    event_rows = await db.execute(
        select(Event).where(condition).order_by(order_clause).offset(offset).limit(limit)
    )
    events = list(event_rows.scalars().all())

    # Batch load the caller's RSVPs across the page to avoid N+1 queries
    rsvped_ids: set[uuid.UUID] = set()
    if events:
        event_ids = [event.id for event in events]
        rsvp_rows = await db.execute(
            select(EventRsvp.event_id).where(
                EventRsvp.user_id == current_user.id,
                EventRsvp.event_id.in_(event_ids),
            )
        )
        rsvped_ids = set(rsvp_rows.scalars().all())

    items = [_to_event_response(event, event.id in rsvped_ids) for event in events]
    total_pages = math.ceil(total / limit) if total > 0 else 0

    return PaginatedEventsResponse(
        items=items,
        total=total,
        page=page,
        limit=limit,
        total_pages=total_pages,
        has_next=(page < total_pages),
    )


# Ensure only the event creator or an admin can edit or delete an event
def _ensure_can_manage_event(event: Event, current_user: Profile) -> None:
    if event.created_by != current_user.id and current_user.role != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only the event creator or an admin can manage this event.",
        )


# Create a new upcoming campus event (any authenticated user, no moderation)
@router.post("", response_model=EventResponse, status_code=status.HTTP_201_CREATED)
@limiter.limit("20/minute")
async def create_event(
    request: Request,
    payload: EventCreateRequest,
    current_user: Profile = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> EventResponse:
    event = Event(
        created_by=current_user.id,
        title=payload.title,
        description=payload.description,
        location=payload.location,
        organizer=payload.organizer,
        starts_at=payload.starts_at,
        ends_at=payload.ends_at,
    )
    db.add(event)
    await db.commit()
    await db.refresh(event)
    return _to_event_response(event, is_rsvped=False)


# Update an existing campus event's details (Creator or Admin)
@router.patch("/{event_id}", response_model=EventResponse)
async def update_event(
    event_id: uuid.UUID,
    payload: EventUpdateRequest,
    current_user: Profile = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> EventResponse:
    event = await _get_event_or_404(db, event_id)
    _ensure_can_manage_event(event, current_user)
    updates = payload.model_dump(exclude_unset=True)

    # Validate effective start/end time ordering across partial updates
    effective_start = _as_utc(updates.get("starts_at") or event.starts_at)
    effective_end_raw = updates.get("ends_at", event.ends_at)
    if effective_end_raw is not None and _as_utc(effective_end_raw) <= effective_start:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            detail="Event end time must be after start time.",
        )

    for field_name, field_value in updates.items():
        if field_value is None and field_name != "ends_at":
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
                detail=f"Field '{field_name}' cannot be null.",
            )
        setattr(event, field_name, field_value)

    await db.commit()
    await db.refresh(event)

    # Check whether the caller has RSVPed to this event
    rsvp_row = await db.execute(
        select(EventRsvp.event_id).where(
            EventRsvp.event_id == event.id,
            EventRsvp.user_id == current_user.id,
        )
    )
    return _to_event_response(event, is_rsvped=rsvp_row.scalar_one_or_none() is not None)


# Delete a campus event (Creator or Admin)
@router.delete("/{event_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_event(
    event_id: uuid.UUID,
    current_user: Profile = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> Response:
    event = await _get_event_or_404(db, event_id)
    _ensure_can_manage_event(event, current_user)
    await db.delete(event)
    await db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)


# Toggle interested/going RSVP for the authenticated user on an event
@router.post("/{event_id}/rsvp", response_model=EventRsvpResponse)
@limiter.limit("60/minute")
async def toggle_event_rsvp(
    request: Request,
    event_id: uuid.UUID,
    current_user: Profile = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> EventRsvpResponse:
    event = await _get_event_or_404(db, event_id)

    # Look up existing RSVP record for this user and event
    rsvp_result = await db.execute(
        select(EventRsvp).where(
            EventRsvp.event_id == event.id,
            EventRsvp.user_id == current_user.id,
        )
    )
    existing_rsvp = rsvp_result.scalar_one_or_none()

    if existing_rsvp is not None:
        await db.delete(existing_rsvp)
        is_rsvped = False
    else:
        db.add(EventRsvp(event_id=event.id, user_id=current_user.id))
        is_rsvped = True

    # Flush RSVP mutation and recompute rsvp_count from authoritative rows
    await db.flush()
    count_result = await db.execute(
        select(func.count(EventRsvp.user_id)).where(EventRsvp.event_id == event.id)
    )
    event.rsvp_count = int(count_result.scalar_one())
    await db.commit()

    return EventRsvpResponse(
        event_id=event.id,
        rsvp_count=event.rsvp_count,
        is_rsvped=is_rsvped,
    )
