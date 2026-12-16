"""
Comments REST Router for CampusBoard (1-Level Nested Replies).

Provides endpoints for listing post comments with 1-level nested replies,
creating moderated comments/replies, and deleting comments (with cascade
cleanup and denormalized comment_count synchronization).
"""

import uuid

from fastapi import APIRouter, Depends, HTTPException, Request, Response, status
from sqlalchemy import asc, delete, func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.rate_limit import limiter
from app.core.security import ensure_owner_or_admin, get_current_user
from app.models.comment import Comment
from app.models.post import Post
from app.models.profile import Profile
from app.schemas.comment import (
    CommentAuthorSummary,
    CommentCreateRequest,
    CommentListResponse,
    CommentReplyResponse,
    CommentResponse,
)
from app.services.moderation import enforce_moderation

# Comments API router mounted under /api/v1
router = APIRouter(tags=["Comments"])


# Load a Post by UUID or raise HTTP 404 when missing
async def _get_post_or_404(db: AsyncSession, post_id: uuid.UUID) -> Post:
    result = await db.execute(select(Post).where(Post.id == post_id))
    post = result.scalar_one_or_none()
    if post is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Post not found.",
        )
    return post


# Recompute and persist the post's denormalized comment_count from authoritative rows
async def _sync_post_comment_count(db: AsyncSession, post: Post) -> None:
    count_result = await db.execute(
        select(func.count(Comment.id)).where(Comment.post_id == post.id)
    )
    post.comment_count = int(count_result.scalar_one())


# Convert a Profile ORM row into a CommentAuthorSummary if present
def _to_author_summary(profile: Profile | None) -> CommentAuthorSummary | None:
    return CommentAuthorSummary.model_validate(profile) if profile is not None else None


# List top-level comments for a post with 1-level nested replies
@router.get("/posts/{post_id}/comments", response_model=CommentListResponse)
async def list_post_comments(
    post_id: uuid.UUID,
    current_user: Profile = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> CommentListResponse:
    await _get_post_or_404(db, post_id)

    # Fetch all comments for the post ordered chronologically
    rows = await db.execute(
        select(Comment).where(Comment.post_id == post_id).order_by(asc(Comment.created_at))
    )
    all_comments = list(rows.scalars().all())
    if not all_comments:
        return CommentListResponse(items=[], total=0)

    # Batch load all comment author profiles to prevent N+1 queries
    author_ids = {comment.author_id for comment in all_comments}
    profile_rows = await db.execute(select(Profile).where(Profile.id.in_(author_ids)))
    authors_by_id = {profile.id: profile for profile in profile_rows.scalars().all()}

    # Group replies under their parent comment IDs
    replies_by_parent: dict[uuid.UUID, list[CommentReplyResponse]] = {}
    top_level: list[Comment] = []
    for comment in all_comments:
        if comment.parent_id is None:
            top_level.append(comment)
        else:
            replies_by_parent.setdefault(comment.parent_id, []).append(
                CommentReplyResponse(
                    id=comment.id,
                    post_id=comment.post_id,
                    parent_id=comment.parent_id,
                    body=comment.body,
                    author=_to_author_summary(authors_by_id.get(comment.author_id)),
                    is_owner=(comment.author_id == current_user.id),
                    created_at=comment.created_at,
                )
            )

    items = [
        CommentResponse(
            id=comment.id,
            post_id=comment.post_id,
            parent_id=None,
            body=comment.body,
            author=_to_author_summary(authors_by_id.get(comment.author_id)),
            is_owner=(comment.author_id == current_user.id),
            created_at=comment.created_at,
            replies=replies_by_parent.get(comment.id, []),
        )
        for comment in top_level
    ]
    return CommentListResponse(items=items, total=len(all_comments))


# Create a moderated top-level comment or 1-level reply on a post
@router.post(
    "/posts/{post_id}/comments",
    response_model=CommentResponse,
    status_code=status.HTTP_201_CREATED,
)
@limiter.limit("30/minute")
async def create_comment(
    request: Request,
    post_id: uuid.UUID,
    payload: CommentCreateRequest,
    current_user: Profile = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> CommentResponse:
    post = await _get_post_or_404(db, post_id)

    # Validate parent comment exists on this post and enforce strict 1-level nesting
    if payload.parent_id is not None:
        parent_result = await db.execute(select(Comment).where(Comment.id == payload.parent_id))
        parent_comment = parent_result.scalar_one_or_none()
        if parent_comment is None or parent_comment.post_id != post_id:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Parent comment not found on this post.",
            )
        if parent_comment.parent_id is not None:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Replies can only be nested one level deep.",
            )

    # Run dual-layer moderation before persisting comment text
    await enforce_moderation(payload.body)

    comment = Comment(
        post_id=post.id,
        author_id=current_user.id,
        parent_id=payload.parent_id,
        body=payload.body,
    )
    db.add(comment)
    await db.flush()
    await _sync_post_comment_count(db, post)
    await db.commit()
    await db.refresh(comment)

    return CommentResponse(
        id=comment.id,
        post_id=comment.post_id,
        parent_id=comment.parent_id,
        body=comment.body,
        author=_to_author_summary(current_user),
        is_owner=True,
        created_at=comment.created_at,
        replies=[],
    )


# Delete a comment (and its nested replies) if caller is author or admin
@router.delete("/comments/{comment_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_comment(
    comment_id: uuid.UUID,
    current_user: Profile = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> Response:
    comment_result = await db.execute(select(Comment).where(Comment.id == comment_id))
    comment = comment_result.scalar_one_or_none()
    if comment is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Comment not found.",
        )

    ensure_owner_or_admin(comment.author_id, current_user)

    # Explicitly delete child replies so SQLite and PostgreSQL behave identically
    await db.execute(delete(Comment).where(Comment.parent_id == comment.id))
    post_id = comment.post_id
    await db.delete(comment)
    await db.flush()

    # Keep parent post's denormalized comment_count accurate
    post_result = await db.execute(select(Post).where(Post.id == post_id))
    post = post_result.scalar_one_or_none()
    if post is not None:
        await _sync_post_comment_count(db, post)

    await db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)
