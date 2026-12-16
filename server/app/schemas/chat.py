"""
Real-Time Chat Pydantic v2 Schemas for CampusBoard.

Defines typed request and response models for chat channels, cursor-paginated
message history, and incoming Socket.IO chat payloads.
"""

import uuid
from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field


# Public sender summary embedded in REST chat history and Socket.IO broadcasts
class ChatSenderSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    full_name: str
    avatar_url: str | None
    department: str | None
    role: str


# Preset chat channel metadata returned by GET /api/v1/chat/channels
class ChatChannelResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    slug: str
    name: str
    description: str


# Serialized chat message shared between REST history and Socket.IO new_message
class ChatMessageResponse(BaseModel):
    id: uuid.UUID
    channel_slug: str
    content: str
    created_at: datetime
    sender: ChatSenderSummary | None


# Cursor-paginated chat history response for a single channel
class ChatMessagesPageResponse(BaseModel):
    channel_slug: str
    items: list[ChatMessageResponse]
    next_cursor: str | None = None
    has_more: bool = False


# Validated Socket.IO payload for joining/leaving a channel or typing indicators
class ChannelActionPayload(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)

    channel_slug: str = Field(min_length=1, max_length=50)


# Validated Socket.IO payload for sending a moderated live chat message
class SendMessagePayload(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)

    channel_slug: str = Field(min_length=1, max_length=50)
    content: str = Field(min_length=1, max_length=2000)
