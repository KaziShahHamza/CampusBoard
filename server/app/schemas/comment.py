"""
Comment Pydantic v2 Request and Response Schemas for CampusBoard.

Defines strictly validated input payloads and 1-level nested comment response
models for post discussions and replies.
"""

import uuid
from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field


# Public author summary embedded inside each comment and reply
class CommentAuthorSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    full_name: str
    department: str | None
    batch: str | None
    avatar_url: str | None
    role: str


# Validated payload for creating a top-level comment or 1-level reply
class CommentCreateRequest(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)

    body: str = Field(min_length=1, max_length=2000)
    parent_id: uuid.UUID | None = None


# Serialized reply item nested one level beneath a top-level comment
class CommentReplyResponse(BaseModel):
    id: uuid.UUID
    post_id: uuid.UUID
    parent_id: uuid.UUID
    body: str
    author: CommentAuthorSummary | None
    is_owner: bool
    created_at: datetime


# Serialized top-level comment with its 1-level nested replies
class CommentResponse(BaseModel):
    id: uuid.UUID
    post_id: uuid.UUID
    parent_id: uuid.UUID | None
    body: str
    author: CommentAuthorSummary | None
    is_owner: bool
    created_at: datetime
    replies: list[CommentReplyResponse] = Field(default_factory=list)


# Response wrapper containing all top-level comments and total comment count
class CommentListResponse(BaseModel):
    items: list[CommentResponse]
    total: int
