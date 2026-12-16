"""
User Profile REST Router for CampusBoard.

Exposes authenticated endpoints for viewing and updating the current user's
profile (including first-login onboarding) and viewing public student profiles
without leaking private emails or anonymous complaints.
"""

import uuid

from fastapi import APIRouter, Depends, HTTPException, Request, status
from sqlalchemy import desc, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import get_settings
from app.core.database import get_db
from app.core.rate_limit import limiter
from app.core.security import get_current_user
from app.models.comment import Comment
from app.models.post import Post
from app.models.profile import Profile
from app.schemas.profile import (
    ProfileCommentSummary,
    ProfilePostSummary,
    ProfileResponse,
    ProfileUpdateRequest,
    PublicProfileResponse,
)

# Profiles API router mounted under /api/v1/profiles
router = APIRouter(prefix="/profiles", tags=["Profiles"])


# Return the authenticated user's full profile (auto-provisioned on first login)
@router.get("/me", response_model=ProfileResponse)
async def get_my_profile(current_user: Profile = Depends(get_current_user)) -> Profile:
    return current_user


# Update the authenticated user's profile fields and onboarding status
@router.patch("/me", response_model=ProfileResponse)
@limiter.limit("30/minute")
async def update_my_profile(
    request: Request,
    payload: ProfileUpdateRequest,
    current_user: Profile = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> Profile:
    # Apply only fields explicitly provided in the request payload
    updates = payload.model_dump(exclude_unset=True)

    # Validate non-empty full_name when explicitly provided
    if "full_name" in updates and not updates["full_name"]:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            detail="Full name cannot be empty.",
        )

    # Restrict avatar_url to the user's own Supabase Storage folder when configured
    avatar_url = updates.get("avatar_url")
    supabase_url = get_settings().SUPABASE_URL.rstrip("/")
    if avatar_url and supabase_url:
        expected_prefix = f"{supabase_url}/storage/v1/object/public/avatars/{current_user.id}/"
        if ".." in avatar_url or not avatar_url.startswith(expected_prefix):
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
                detail="Avatar URL must point to your own Supabase Storage avatars folder.",
            )

    for field_name, field_value in updates.items():
        setattr(current_user, field_name, field_value)

    # Enforce that onboarding cannot be marked complete without a department
    if current_user.onboarding_completed and not current_user.department:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            detail="Department is required to complete onboarding.",
        )

    await db.commit()
    await db.refresh(current_user)
    return current_user


# Return a student's public profile along with non-anonymous posts and comments
@router.get("/{user_id}", response_model=PublicProfileResponse)
async def get_public_profile(
    user_id: uuid.UUID,
    _: Profile = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> PublicProfileResponse:
    # Look up target user profile
    profile_result = await db.execute(select(Profile).where(Profile.id == user_id))
    target_profile = profile_result.scalar_one_or_none()
    if target_profile is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User profile not found.",
        )

    # Fetch user's public (non-anonymous) posts ordered newest first
    posts_result = await db.execute(
        select(Post)
        .where(Post.author_id == user_id, Post.is_anonymous.is_(False))
        .order_by(desc(Post.created_at))
        .limit(50)
    )
    public_posts = [
        ProfilePostSummary.model_validate(post) for post in posts_result.scalars().all()
    ]

    # Fetch user's recent comments ordered newest first
    comments_result = await db.execute(
        select(Comment)
        .where(Comment.author_id == user_id)
        .order_by(desc(Comment.created_at))
        .limit(50)
    )
    recent_comments = [
        ProfileCommentSummary.model_validate(comment) for comment in comments_result.scalars().all()
    ]

    return PublicProfileResponse(
        id=target_profile.id,
        full_name=target_profile.full_name,
        department=target_profile.department,
        batch=target_profile.batch,
        bio=target_profile.bio,
        avatar_url=target_profile.avatar_url,
        role=target_profile.role,
        created_at=target_profile.created_at,
        posts=public_posts,
        comments=recent_comments,
    )
