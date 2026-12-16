"""
Post and Complain Board Pydantic v2 Request and Response Schemas.

Defines strictly validated input payloads and privacy-aware output models for
creating, listing, and inspecting campus discussion posts and complaints.
"""

import uuid
from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, model_validator

# Allowed board types matching the posts table constraint
BoardType = Literal["discussion", "complaint"]

# Allowed post categories matching domain rules
PostCategory = Literal["academic", "hostel", "transport", "it", "campus_life", "general"]

# Allowed feed timeframe filter options
PostTimeframe = Literal["24h", "7d", "30d", "all"]

# Allowed feed sort options
PostSortOption = Literal["newest", "top", "most_commented"]


# Minimal public author card attached to non-anonymous posts
class PostAuthorSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    full_name: str
    department: str | None
    batch: str | None
    avatar_url: str | None
    role: str


# Validated payload for creating a discussion post or complaint
class PostCreateRequest(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)

    board_type: BoardType
    title: str = Field(min_length=3, max_length=200)
    body: str = Field(min_length=5, max_length=5000)
    category: PostCategory
    department: str = Field(min_length=2, max_length=80)
    is_anonymous: bool = False

    # Reject anonymous flag on non-complaint posts
    @model_validator(mode="after")
    def validate_anonymity_scope(self) -> "PostCreateRequest":
        if self.is_anonymous and self.board_type != "complaint":
            raise ValueError("Anonymous posting is only allowed on the Complain Board.")
        return self


# Privacy-aware post representation returned by feed and detail endpoints
class PostResponse(BaseModel):
    id: uuid.UUID
    board_type: BoardType
    title: str
    body: str
    category: PostCategory
    department: str
    is_anonymous: bool
    is_solved: bool
    is_pinned: bool
    vote_score: int
    comment_count: int
    user_vote: Literal[-1, 0, 1] = 0
    author: PostAuthorSummary | None
    author_display_name: str
    is_owner: bool
    created_at: datetime
    updated_at: datetime


# Paginated response wrapper for Discussion Feed and Complain Board listings
class PaginatedPostsResponse(BaseModel):
    items: list[PostResponse]
    total: int
    page: int
    limit: int
    total_pages: int
    has_next: bool


# Validated payload for casting, switching, or clearing a vote on a post
class PostVoteRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    value: Literal[-1, 0, 1]


# Updated vote state returned after a user votes on a post
class PostVoteResponse(BaseModel):
    post_id: uuid.UUID
    vote_score: int
    user_vote: Literal[-1, 0, 1]
