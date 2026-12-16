"""
Idempotent Demo Seed Script Tests for CampusBoard.

Verifies that seed_demo_database provisions all 4 demo accounts (1 Admin + 3
Students), seeds posts, complaints, nested comments, votes, events, RSVPs, and
chat messages with accurate denormalized counts, and stays strictly idempotent
across repeated executions.
"""

import uuid

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import get_settings
from app.models.chat import ChatChannel, ChatMessage
from app.models.comment import Comment
from app.models.event import Event, EventRsvp
from app.models.post import Post, PostVote
from app.models.profile import Profile
from scripts.demo_events_chat import DEMO_CHAT_MESSAGES, DEMO_EVENT_RSVPS, DEMO_EVENTS
from scripts.demo_users_posts import (
    DEMO_COMMENTS,
    DEMO_POSTS,
    DEMO_USERS,
    DEMO_VOTES,
    DemoUserSpec,
    demo_uuid,
)
from scripts.seed_demo import seed_demo_database


# Deterministic in-memory mock provisioner replacing live Supabase Admin API calls
async def _mock_provisioner(
    users: tuple[DemoUserSpec, ...],
    _settings: object,
) -> dict[str, uuid.UUID]:
    return {spec.key: demo_uuid(f"user-{spec.key}") for spec in users}


# Verify demo seed populates all tables accurately and does not duplicate on rerun
async def test_seed_demo_database_is_complete_and_idempotent(db_session: AsyncSession) -> None:
    settings = get_settings()

    first_ids = await seed_demo_database(db_session, settings, provisioner=_mock_provisioner)
    assert set(first_ids.keys()) == {"admin", "cse", "eee", "bba"}

    # Re-run seeding to confirm strict idempotency
    second_ids = await seed_demo_database(db_session, settings, provisioner=_mock_provisioner)
    assert second_ids == first_ids

    profile_count = (await db_session.execute(select(func.count(Profile.id)))).scalar_one()
    post_count = (await db_session.execute(select(func.count(Post.id)))).scalar_one()
    comment_count = (await db_session.execute(select(func.count(Comment.id)))).scalar_one()
    vote_count = (await db_session.execute(select(func.count(PostVote.post_id)))).scalar_one()
    event_count = (await db_session.execute(select(func.count(Event.id)))).scalar_one()
    rsvp_count = (await db_session.execute(select(func.count(EventRsvp.event_id)))).scalar_one()
    channel_count = (await db_session.execute(select(func.count(ChatChannel.id)))).scalar_one()
    chat_count = (await db_session.execute(select(func.count(ChatMessage.id)))).scalar_one()

    assert profile_count == len(DEMO_USERS)
    assert post_count == len(DEMO_POSTS)
    assert comment_count == len(DEMO_COMMENTS)
    assert vote_count == len(DEMO_VOTES)
    assert event_count == len(DEMO_EVENTS)
    assert rsvp_count == len(DEMO_EVENT_RSVPS)
    assert channel_count == 4
    assert chat_count == len(DEMO_CHAT_MESSAGES)

    # Confirm admin role and denormalized counts were synced accurately
    admin_profile = await db_session.get(Profile, first_ids["admin"])
    assert admin_profile is not None and admin_profile.role == "admin"

    dsa_post = await db_session.get(Post, demo_uuid("post-cse-dsa-study-group"))
    assert dsa_post is not None
    assert dsa_post.comment_count == 2
    assert dsa_post.vote_score == 3

    hackathon = await db_session.get(Event, demo_uuid("event-hackathon-2026"))
    assert hackathon is not None
    assert hackathon.rsvp_count == 3
