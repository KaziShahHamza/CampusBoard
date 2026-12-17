"""
Posts and Complain Board REST Router for CampusBoard.

Provides authenticated endpoints for listing, creating (with dual-layer
moderation), retrieving, and deleting discussion posts and complaints while
enforcing anonymous complaint privacy and owner/admin authorization.
"""

import uuid

from fastapi import APIRouter, Depends, HTTPException, Query, Request, Response, status
from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.rate_limit import limiter
from app.core.security import ensure_owner_or_admin, get_current_user, require_admin
from app.models.post import Post, PostVote
from app.models.profile import Profile
from app.schemas.post import (
    BoardType,
    PaginatedPostsResponse,
    PostCategory,
    PostCreateRequest,
    PostResponse,
    PostSortOption,
    PostTimeframe,
    PostVoteRequest,
    PostVoteResponse,
)
from app.services.moderation import enforce_moderation
from app.services.post_service import get_hydrated_post, list_paginated_posts

# Posts API router mounted under /api/v1/posts
router = APIRouter(prefix="/posts", tags=["Posts"])


# Load a Post by UUID or raise HTTP 404 when not found
async def _get_post_or_404(db: AsyncSession, post_id: uuid.UUID) -> Post:
    result = await db.execute(select(Post).where(Post.id == post_id))
    post = result.scalar_one_or_none()
    if post is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Post not found.",
        )
    return post


# List paginated discussion posts or complaints with filters and search
@router.get("", response_model=PaginatedPostsResponse)
async def list_posts(
    board_type: BoardType | None = Query(default=None),
    department: str | None = Query(default=None, max_length=80),
    category: PostCategory | None = Query(default=None),
    is_solved: bool | None = Query(default=None),
    timeframe: PostTimeframe | None = Query(default=None),
    sort: PostSortOption = Query(default="newest"),
    search: str | None = Query(default=None, max_length=120),
    page: int = Query(default=1, ge=1),
    limit: int = Query(default=20, ge=1, le=50),
    current_user: Profile = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> PaginatedPostsResponse:
    return await list_paginated_posts(
        db=db,
        current_user_id=current_user.id,
        board_type=board_type,
        department=department,
        category=category,
        is_solved=is_solved,
        timeframe=timeframe,
        sort=sort,
        search=search,
        page=page,
        limit=limit,
    )


# Create a new moderated discussion post or complaint
@router.post("", response_model=PostResponse, status_code=status.HTTP_201_CREATED)
@limiter.limit("15/minute")
async def create_post(
    request: Request,
    payload: PostCreateRequest,
    current_user: Profile = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> PostResponse:
    # Run dual-layer moderation (local English/Bangla slang + Gemini) before saving
    await enforce_moderation(payload.title, payload.body)

    # Always derive author_id from the verified JWT profile
    post = Post(
        author_id=current_user.id,
        board_type=payload.board_type,
        title=payload.title,
        body=payload.body,
        category=payload.category,
        department=payload.department,
        is_anonymous=payload.is_anonymous,
    )
    db.add(post)
    await db.commit()
    await db.refresh(post)
    return await get_hydrated_post(db, post, current_user.id)


# Retrieve a single post by ID with anonymous author privacy preserved
@router.get("/{post_id}", response_model=PostResponse)
async def get_post(
    post_id: uuid.UUID,
    current_user: Profile = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> PostResponse:
    post = await _get_post_or_404(db, post_id)
    return await get_hydrated_post(db, post, current_user.id)


# Delete a post if the caller is the post author or an administrator
@router.delete("/{post_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_post(
    post_id: uuid.UUID,
    current_user: Profile = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> Response:
    post = await _get_post_or_404(db, post_id)
    ensure_owner_or_admin(post.author_id, current_user)
    await db.delete(post)
    await db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)


# Toggle a post's solved status (allowed for the post author or an administrator)
@router.patch("/{post_id}/solve", response_model=PostResponse)
async def toggle_post_solved(
    post_id: uuid.UUID,
    current_user: Profile = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> PostResponse:
    post = await _get_post_or_404(db, post_id)
    ensure_owner_or_admin(post.author_id, current_user)
    post.is_solved = not post.is_solved
    await db.commit()
    await db.refresh(post)
    return await get_hydrated_post(db, post, current_user.id)


# Toggle a post's pinned announcement status (strictly administrators only)
@router.patch("/{post_id}/pin", response_model=PostResponse)
async def toggle_post_pinned(
    post_id: uuid.UUID,
    admin_user: Profile = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
) -> PostResponse:
    post = await _get_post_or_404(db, post_id)
    post.is_pinned = not post.is_pinned
    await db.commit()
    await db.refresh(post)
    return await get_hydrated_post(db, post, admin_user.id)


# Cast, switch, or clear (+1, -1, 0) the authenticated user's vote on a post
@router.post("/{post_id}/vote", response_model=PostVoteResponse)
@limiter.limit("60/minute")
async def vote_on_post(
    request: Request,
    post_id: uuid.UUID,
    payload: PostVoteRequest,
    current_user: Profile = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> PostVoteResponse:
    post = await _get_post_or_404(db, post_id)

    # Fetch any existing vote cast by this user on the target post
    vote_result = await db.execute(
        select(PostVote).where(
            PostVote.post_id == post.id,
            PostVote.user_id == current_user.id,
        )
    )
    existing_vote = vote_result.scalar_one_or_none()

    # Apply vote mutation and recover cleanly from concurrent double-click races
    try:
        if payload.value == 0:
            if existing_vote is not None:
                await db.delete(existing_vote)
        elif existing_vote is None:
            db.add(PostVote(post_id=post.id, user_id=current_user.id, value=payload.value))
        else:
            existing_vote.value = payload.value
        await db.flush()
    except IntegrityError:
        await db.rollback()
        post = await _get_post_or_404(db, post_id)
        retry_row = await db.execute(
            select(PostVote).where(
                PostVote.post_id == post.id,
                PostVote.user_id == current_user.id,
            )
        )
        retry_vote = retry_row.scalar_one_or_none()
        if payload.value == 0 and retry_vote is not None:
            await db.delete(retry_vote)
        elif payload.value != 0 and retry_vote is not None:
            retry_vote.value = payload.value
        elif payload.value != 0:
            db.add(PostVote(post_id=post.id, user_id=current_user.id, value=payload.value))
        await db.flush()

    score_result = await db.execute(
        select(func.coalesce(func.sum(PostVote.value), 0)).where(PostVote.post_id == post.id)
    )
    post.vote_score = int(score_result.scalar_one())
    await db.commit()

    return PostVoteResponse(
        post_id=post.id,
        vote_score=post.vote_score,
        user_vote=payload.value,
    )
