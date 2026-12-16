"""
Chat History REST Router for CampusBoard.

Exposes authenticated endpoints for listing preset campus chat channels and
fetching cursor-paginated message history (max 100 retained messages/channel).
"""

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.security import get_current_user
from app.models.chat import CHAT_MAX_MESSAGES_PER_CHANNEL
from app.models.profile import Profile
from app.schemas.chat import ChatChannelResponse, ChatMessagesPageResponse
from app.services.chat_service import (
    ensure_preset_channels,
    get_channel_by_slug,
    list_channel_messages,
)

# Chat REST API router mounted under /api/v1/chat
router = APIRouter(prefix="/chat", tags=["Chat"])


# List all preset campus chat channels (#general, #academics, #campus-life, #help)
@router.get("/channels", response_model=list[ChatChannelResponse])
async def list_chat_channels(
    _: Profile = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> list[ChatChannelResponse]:
    channels = await ensure_preset_channels(db)
    return [ChatChannelResponse.model_validate(channel) for channel in channels]


# Fetch cursor-paginated message history for a specific preset chat channel
@router.get("/channels/{slug}/messages", response_model=ChatMessagesPageResponse)
async def get_channel_messages(
    slug: str,
    cursor: str | None = Query(default=None, max_length=120),
    limit: int = Query(default=50, ge=1, le=CHAT_MAX_MESSAGES_PER_CHANNEL),
    _: Profile = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> ChatMessagesPageResponse:
    channel = await get_channel_by_slug(db, slug)
    if channel is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Chat channel not found.",
        )
    return await list_channel_messages(db, channel, cursor=cursor, limit=limit)
