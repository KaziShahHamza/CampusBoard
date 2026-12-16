"""
Chat Channel, Cursor Pagination, and 100-Message Rolling Retention Service.

Manages preset campus chat channels, cursor-paginated message history with batch
sender hydration, and atomic 100-message rolling retention pruning per channel.
"""

import base64
import uuid
from datetime import UTC, datetime

from fastapi import HTTPException, status
from sqlalchemy import and_, delete, desc, or_, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.chat import (
    CHAT_MAX_MESSAGES_PER_CHANNEL,
    PRESET_CHAT_CHANNELS,
    ChatChannel,
    ChatMessage,
)
from app.models.profile import Profile
from app.schemas.chat import (
    ChatMessageResponse,
    ChatMessagesPageResponse,
    ChatSenderSummary,
)

# Canonical ordering index for preset campus chat channels
_PRESET_ORDER = {slug: idx for idx, (slug, _, _) in enumerate(PRESET_CHAT_CHANNELS)}


# Normalize a possibly naive timestamp to timezone-aware UTC
def _as_utc(value: datetime) -> datetime:
    if value.tzinfo is None:
        return value.replace(tzinfo=UTC)
    return value.astimezone(UTC)


# Encode a message's (created_at, id) pair into a URL-safe opaque pagination cursor
def encode_message_cursor(created_at: datetime, message_id: uuid.UUID) -> str:
    raw = f"{_as_utc(created_at).isoformat()}|{message_id}".encode()
    return base64.urlsafe_b64encode(raw).decode("ascii")


# Decode and validate an incoming URL-safe message pagination cursor
def decode_message_cursor(cursor: str) -> tuple[datetime, uuid.UUID]:
    try:
        decoded = base64.urlsafe_b64decode(cursor.encode("ascii")).decode("utf-8")
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid pagination cursor encoding.",
        ) from exc

    parts = decoded.split("|", 1)
    if len(parts) != 2:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid pagination cursor format.",
        )
    try:
        parsed_dt = _as_utc(datetime.fromisoformat(parts[0]))
        parsed_id = uuid.UUID(parts[1])
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid pagination cursor values.",
        ) from exc
    return parsed_dt, parsed_id


# Ensure all preset campus chat channels exist and return them in canonical order
async def ensure_preset_channels(db: AsyncSession) -> list[ChatChannel]:
    existing_rows = await db.execute(select(ChatChannel))
    existing = list(existing_rows.scalars().all())
    existing_slugs = {channel.slug for channel in existing}

    missing = [item for item in PRESET_CHAT_CHANNELS if item[0] not in existing_slugs]
    if missing:
        for slug, name, description in missing:
            db.add(ChatChannel(slug=slug, name=name, description=description))
        try:
            await db.commit()
        except IntegrityError:
            await db.rollback()
        refreshed_rows = await db.execute(select(ChatChannel))
        existing = list(refreshed_rows.scalars().all())

    return sorted(existing, key=lambda ch: (_PRESET_ORDER.get(ch.slug, 99), ch.slug))


# Look up a preset chat channel by slug (seeding presets first if needed)
async def get_channel_by_slug(db: AsyncSession, slug: str) -> ChatChannel | None:
    normalized = slug.strip().lower()
    result = await db.execute(select(ChatChannel).where(ChatChannel.slug == normalized))
    channel = result.scalar_one_or_none()
    if channel is not None:
        return channel

    # Ensure preset channels are initialized (e.g., on fresh test databases)
    channels = await ensure_preset_channels(db)
    for item in channels:
        if item.slug == normalized:
            return item
    return None


# Enforce strict rolling retention by deleting messages outside the newest N rows
async def prune_channel_messages(
    db: AsyncSession,
    channel_id: uuid.UUID,
    max_messages: int = CHAT_MAX_MESSAGES_PER_CHANNEL,
) -> int:
    # Select IDs of the newest max_messages rows ordered deterministically
    keep_subquery = (
        select(ChatMessage.id)
        .where(ChatMessage.channel_id == channel_id)
        .order_by(desc(ChatMessage.created_at), desc(ChatMessage.id))
        .limit(max_messages)
    )
    delete_stmt = delete(ChatMessage).where(
        ChatMessage.channel_id == channel_id,
        ChatMessage.id.not_in(keep_subquery),
    )
    result = await db.execute(delete_stmt)
    return int(result.rowcount or 0)


# Persist a moderated chat message and atomically enforce 100-message retention
async def save_chat_message(
    db: AsyncSession,
    channel: ChatChannel,
    sender: Profile,
    content: str,
    max_messages: int = CHAT_MAX_MESSAGES_PER_CHANNEL,
) -> ChatMessageResponse:
    message = ChatMessage(
        channel_id=channel.id,
        sender_id=sender.id,
        content=content,
    )
    db.add(message)
    await db.flush()
    await prune_channel_messages(db, channel.id, max_messages=max_messages)
    await db.commit()
    await db.refresh(message)

    return ChatMessageResponse(
        id=message.id,
        channel_slug=channel.slug,
        content=message.content,
        created_at=message.created_at,
        sender=ChatSenderSummary.model_validate(sender),
    )


# Fetch cursor-paginated chat history for a channel with batch sender hydration
async def list_channel_messages(
    db: AsyncSession,
    channel: ChatChannel,
    *,
    cursor: str | None = None,
    limit: int = 50,
) -> ChatMessagesPageResponse:
    conditions = [ChatMessage.channel_id == channel.id]
    if cursor is not None and cursor.strip():
        cursor_dt, cursor_id = decode_message_cursor(cursor.strip())
        conditions.append(
            or_(
                ChatMessage.created_at < cursor_dt,
                and_(ChatMessage.created_at == cursor_dt, ChatMessage.id < cursor_id),
            )
        )

    # Fetch limit + 1 newest-first rows to detect whether older history exists
    stmt = (
        select(ChatMessage)
        .where(*conditions)
        .order_by(desc(ChatMessage.created_at), desc(ChatMessage.id))
        .limit(limit + 1)
    )
    rows = list((await db.execute(stmt)).scalars().all())
    has_more = len(rows) > limit
    page_rows = rows[:limit]

    # Compute next_cursor from the oldest item in this slice before reversing
    next_cursor: str | None = None
    if has_more and page_rows:
        oldest = page_rows[-1]
        next_cursor = encode_message_cursor(oldest.created_at, oldest.id)

    # Batch load all sender profiles to prevent N+1 queries
    sender_ids = {msg.sender_id for msg in page_rows}
    senders_by_id: dict[uuid.UUID, Profile] = {}
    if sender_ids:
        sender_rows = await db.execute(select(Profile).where(Profile.id.in_(sender_ids)))
        senders_by_id = {profile.id: profile for profile in sender_rows.scalars().all()}

    # Return items oldest-to-newest for natural top-to-bottom chat rendering
    ordered_rows = list(reversed(page_rows))
    items = [
        ChatMessageResponse(
            id=msg.id,
            channel_slug=channel.slug,
            content=msg.content,
            created_at=msg.created_at,
            sender=(
                ChatSenderSummary.model_validate(senders_by_id[msg.sender_id])
                if msg.sender_id in senders_by_id
                else None
            ),
        )
        for msg in ordered_rows
    ]
    return ChatMessagesPageResponse(
        channel_slug=channel.slug,
        items=items,
        next_cursor=next_cursor,
        has_more=has_more,
    )
