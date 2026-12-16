"""
Post Query, Serialization, and Anonymity Privacy Service.

Encapsulates paginated feed filtering, LIKE search escaping, batch author/vote
hydration (preventing N+1 queries), and strict anonymous complaint redaction.
"""

import math
import uuid
from datetime import UTC, datetime, timedelta

from sqlalchemy import desc, func, or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.post import Post, PostVote
from app.models.profile import Profile
from app.schemas.post import (
    BoardType,
    PaginatedPostsResponse,
    PostAuthorSummary,
    PostCategory,
    PostResponse,
    PostSortOption,
    PostTimeframe,
)

# Display label used when a complaint is submitted anonymously
ANONYMOUS_DISPLAY_NAME = "Anonymous Student"

# Mapping of supported timeframe filter values to lookback durations
_TIMEFRAME_DELTAS: dict[str, timedelta] = {
    "24h": timedelta(hours=24),
    "7d": timedelta(days=7),
    "30d": timedelta(days=30),
}


# Escape SQL LIKE wildcards so user search input is treated as literal text
def _escape_like_pattern(raw: str) -> str:
    return raw.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")


# Serialize a single Post ORM object into a privacy-safe PostResponse
def build_post_response(
    post: Post,
    current_user_id: uuid.UUID,
    author_profile: Profile | None,
    user_vote: int = 0,
) -> PostResponse:
    # Enforce anonymous complaint privacy: never expose author object or ID
    if post.is_anonymous:
        author_summary: PostAuthorSummary | None = None
        display_name = ANONYMOUS_DISPLAY_NAME
    elif author_profile is not None:
        author_summary = PostAuthorSummary.model_validate(author_profile)
        display_name = author_profile.full_name
    else:
        author_summary = None
        display_name = "Campus Member"

    normalized_vote = user_vote if user_vote in (-1, 1) else 0
    return PostResponse(
        id=post.id,
        board_type=post.board_type,  # type: ignore[arg-type]
        title=post.title,
        body=post.body,
        category=post.category,  # type: ignore[arg-type]
        department=post.department,
        is_anonymous=post.is_anonymous,
        is_solved=post.is_solved,
        is_pinned=post.is_pinned,
        vote_score=post.vote_score,
        comment_count=post.comment_count,
        user_vote=normalized_vote,
        author=author_summary,
        author_display_name=display_name,
        is_owner=(post.author_id == current_user_id),
        created_at=post.created_at,
        updated_at=post.updated_at,
    )


# Hydrate a list of posts with their authors and current user's votes in batch
async def hydrate_posts(
    db: AsyncSession,
    posts: list[Post],
    current_user_id: uuid.UUID,
) -> list[PostResponse]:
    if not posts:
        return []

    # Load only non-anonymous authors in a single batch query
    visible_author_ids = {post.author_id for post in posts if not post.is_anonymous}
    authors_by_id: dict[uuid.UUID, Profile] = {}
    if visible_author_ids:
        author_rows = await db.execute(select(Profile).where(Profile.id.in_(visible_author_ids)))
        authors_by_id = {profile.id: profile for profile in author_rows.scalars().all()}

    # Load the current user's vote state across all posts in a single batch query
    post_ids = [post.id for post in posts]
    vote_rows = await db.execute(
        select(PostVote.post_id, PostVote.value).where(
            PostVote.user_id == current_user_id,
            PostVote.post_id.in_(post_ids),
        )
    )
    votes_by_post_id = {row.post_id: int(row.value) for row in vote_rows.all()}

    return [
        build_post_response(
            post=post,
            current_user_id=current_user_id,
            author_profile=None if post.is_anonymous else authors_by_id.get(post.author_id),
            user_vote=votes_by_post_id.get(post.id, 0),
        )
        for post in posts
    ]


# Fetch a single post and hydrate its privacy-safe response representation
async def get_hydrated_post(
    db: AsyncSession,
    post: Post,
    current_user_id: uuid.UUID,
) -> PostResponse:
    hydrated = await hydrate_posts(db, [post], current_user_id)
    return hydrated[0]


# Execute a filtered, sorted, paginated query across posts and complaints
async def list_paginated_posts(
    db: AsyncSession,
    current_user_id: uuid.UUID,
    *,
    board_type: BoardType | None = None,
    department: str | None = None,
    category: PostCategory | None = None,
    is_solved: bool | None = None,
    timeframe: PostTimeframe | None = None,
    sort: PostSortOption = "newest",
    search: str | None = None,
    page: int = 1,
    limit: int = 20,
) -> PaginatedPostsResponse:
    conditions = []

    # Apply structured filter conditions when provided
    if board_type is not None:
        conditions.append(Post.board_type == board_type)
    if department is not None and department.strip():
        conditions.append(func.lower(Post.department) == department.strip().lower())
    if category is not None:
        conditions.append(Post.category == category)
    if is_solved is not None:
        conditions.append(Post.is_solved.is_(is_solved))

    # Apply lookback timeframe filter using UTC timestamps
    if timeframe is not None and timeframe in _TIMEFRAME_DELTAS:
        cutoff = datetime.now(UTC) - _TIMEFRAME_DELTAS[timeframe]
        conditions.append(Post.created_at >= cutoff)

    # Apply escaped case-insensitive keyword search on title and body
    if search is not None and search.strip():
        escaped = _escape_like_pattern(search.strip())
        pattern = f"%{escaped}%"
        conditions.append(
            or_(
                Post.title.ilike(pattern, escape="\\"),
                Post.body.ilike(pattern, escape="\\"),
            )
        )

    # Compute total matching rows for pagination metadata
    count_stmt = select(func.count(Post.id)).where(*conditions)
    total = int((await db.execute(count_stmt)).scalar_one())

    # Determine deterministic sort order keeping pinned announcements on top
    if sort == "top":
        order_clauses = (desc(Post.is_pinned), desc(Post.vote_score), desc(Post.created_at))
    elif sort == "most_commented":
        order_clauses = (desc(Post.is_pinned), desc(Post.comment_count), desc(Post.created_at))
    else:
        order_clauses = (desc(Post.is_pinned), desc(Post.created_at))

    # Fetch requested page slice
    offset = (page - 1) * limit
    items_stmt = (
        select(Post)
        .where(*conditions)
        .order_by(*order_clauses)
        .offset(offset)
        .limit(limit)
    )
    posts = list((await db.execute(items_stmt)).scalars().all())
    hydrated_items = await hydrate_posts(db, posts, current_user_id)

    total_pages = math.ceil(total / limit) if total > 0 else 0
    return PaginatedPostsResponse(
        items=hydrated_items,
        total=total,
        page=page,
        limit=limit,
        total_pages=total_pages,
        has_next=(page < total_pages),
    )
