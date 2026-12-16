"""
Idempotent Demo Accounts and Campus Data Seeder for CampusBoard.

Provisions the 4 demo accounts (1 Admin + 3 Students) via the Supabase Auth
Admin API (when configured) and seeds profiles, posts, complaints, nested
comments, votes, upcoming/past events, RSVPs, and chat messages without
creating duplicates on repeated runs.
"""

import argparse
import asyncio
import logging
import uuid
from collections.abc import Awaitable, Callable
from datetime import UTC, datetime, timedelta

import httpx
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import Settings, get_settings
from app.core.database import AsyncSessionLocal
from app.models.chat import PRESET_CHAT_CHANNELS, ChatChannel, ChatMessage
from app.models.comment import Comment
from app.models.event import Event, EventRsvp
from app.models.post import Post, PostVote
from app.models.profile import Profile
from scripts.demo_events_chat import (
    DEMO_CHAT_MESSAGES,
    DEMO_EVENT_RSVPS,
    DEMO_EVENTS,
)
from scripts.demo_users_posts import (
    DEMO_ACCOUNT_PASSWORD,
    DEMO_COMMENTS,
    DEMO_POSTS,
    DEMO_USERS,
    DEMO_VOTES,
    DemoUserSpec,
    demo_uuid,
)

# Module logger for seed execution visibility in local and Render deploy logs
logger = logging.getLogger("campusboard.seed")

# Type alias for async Supabase Auth provisioning callback returning email -> UUID map
UserProvisioner = Callable[[tuple[DemoUserSpec, ...], Settings], Awaitable[dict[str, uuid.UUID]]]


# Ensure all 4 demo accounts exist in Supabase Auth and return their real UUIDs
async def provision_supabase_demo_users(
    users: tuple[DemoUserSpec, ...],
    settings: Settings,
) -> dict[str, uuid.UUID]:
    base_url = settings.SUPABASE_URL.rstrip("/")
    headers = {
        "apikey": settings.SUPABASE_SERVICE_ROLE_KEY,
        "Authorization": f"Bearer {settings.SUPABASE_SERVICE_ROLE_KEY}",
        "Content-Type": "application/json",
    }
    email_to_id: dict[str, uuid.UUID] = {}

    async with httpx.AsyncClient(timeout=15.0) as client:
        # Fetch existing auth users so repeated runs stay strictly idempotent
        list_resp = await client.get(
            f"{base_url}/auth/v1/admin/users",
            params={"page": 1, "per_page": 200},
            headers=headers,
        )
        list_resp.raise_for_status()
        payload = list_resp.json()
        existing_users = payload.get("users", []) if isinstance(payload, dict) else []
        for item in existing_users:
            email = str(item.get("email", "")).lower()
            raw_id = item.get("id")
            if email and raw_id:
                email_to_id[email] = uuid.UUID(str(raw_id))

        # Create any missing demo account with confirmed email and demo password
        for spec in users:
            email_lower = spec.email.lower()
            if email_lower in email_to_id:
                continue
            create_resp = await client.post(
                f"{base_url}/auth/v1/admin/users",
                headers=headers,
                json={
                    "email": spec.email,
                    "password": DEMO_ACCOUNT_PASSWORD,
                    "email_confirm": True,
                    "user_metadata": {"full_name": spec.full_name},
                },
            )
            create_resp.raise_for_status()
            created = create_resp.json()
            email_to_id[email_lower] = uuid.UUID(str(created["id"]))

    return {spec.key: email_to_id[spec.email.lower()] for spec in users}


# Upsert the 4 demo profiles into PostgreSQL with completed onboarding state
async def _seed_profiles(db: AsyncSession, user_ids: dict[str, uuid.UUID]) -> None:
    for spec in DEMO_USERS:
        uid = user_ids[spec.key]
        existing = await db.get(Profile, uid)
        if existing is None:
            by_email = await db.execute(select(Profile).where(Profile.email == spec.email))
            existing = by_email.scalar_one_or_none()
        if existing is None:
            db.add(
                Profile(
                    id=uid,
                    email=spec.email,
                    full_name=spec.full_name,
                    department=spec.department,
                    batch=spec.batch,
                    bio=spec.bio,
                    role=spec.role,
                    onboarding_completed=True,
                )
            )
        else:
            existing.full_name = spec.full_name
            existing.department = spec.department
            existing.batch = spec.batch
            existing.bio = spec.bio
            existing.role = spec.role
            existing.onboarding_completed = True
    await db.flush()


# Seed discussion posts, complaints, nested comments, and votes with synced counts
async def _seed_posts_and_comments(
    db: AsyncSession,
    user_ids: dict[str, uuid.UUID],
    now_utc: datetime,
) -> None:
    post_ids: dict[str, uuid.UUID] = {}
    for item in DEMO_POSTS:
        key = str(item["key"])
        pid = demo_uuid(key)
        post_ids[key] = pid
        if await db.get(Post, pid) is None:
            created_at = now_utc - timedelta(hours=int(item["hours_ago"]))
            db.add(
                Post(
                    id=pid,
                    author_id=user_ids[str(item["author_key"])],
                    board_type=str(item["board_type"]),
                    title=str(item["title"]),
                    body=str(item["body"]),
                    category=str(item["category"]),
                    department=str(item["department"]),
                    is_anonymous=bool(item["is_anonymous"]),
                    is_solved=bool(item["is_solved"]),
                    is_pinned=bool(item["is_pinned"]),
                    created_at=created_at,
                    updated_at=created_at,
                )
            )
    await db.flush()

    for item in DEMO_COMMENTS:
        cid = demo_uuid(str(item["key"]))
        if await db.get(Comment, cid) is None:
            parent_key = item["parent_key"]
            db.add(
                Comment(
                    id=cid,
                    post_id=post_ids[str(item["post_key"])],
                    author_id=user_ids[str(item["author_key"])],
                    parent_id=demo_uuid(str(parent_key)) if parent_key else None,
                    body=str(item["body"]),
                    created_at=now_utc - timedelta(hours=int(item["hours_ago"])),
                )
            )

    for post_key, voter_key, value in DEMO_VOTES:
        pid = post_ids[post_key]
        uid = user_ids[voter_key]
        vote_exists = await db.execute(
            select(PostVote).where(PostVote.post_id == pid, PostVote.user_id == uid)
        )
        if vote_exists.scalar_one_or_none() is None:
            db.add(PostVote(post_id=pid, user_id=uid, value=value))
    await db.flush()

    # Recompute exact denormalized vote_score and comment_count for seeded posts
    for pid in post_ids.values():
        post = await db.get(Post, pid)
        if post is None:
            continue
        score = (
            await db.execute(
                select(func.coalesce(func.sum(PostVote.value), 0)).where(PostVote.post_id == pid)
            )
        ).scalar_one()
        comments = (
            await db.execute(select(func.count(Comment.id)).where(Comment.post_id == pid))
        ).scalar_one()
        post.vote_score = int(score)
        post.comment_count = int(comments)


# Seed upcoming and past events along with RSVPs and synced rsvp_count values
async def _seed_events(
    db: AsyncSession,
    user_ids: dict[str, uuid.UUID],
    now_utc: datetime,
) -> None:
    event_ids: dict[str, uuid.UUID] = {}
    for item in DEMO_EVENTS:
        key = str(item["key"])
        eid = demo_uuid(key)
        event_ids[key] = eid
        if await db.get(Event, eid) is None:
            starts_at = (now_utc + timedelta(days=int(item["offset_days"]))).replace(
                minute=0, second=0, microsecond=0
            )
            ends_at = starts_at + timedelta(hours=int(item["duration_hours"]))
            db.add(
                Event(
                    id=eid,
                    created_by=user_ids[str(item["creator_key"])],
                    title=str(item["title"]),
                    description=str(item["description"]),
                    location=str(item["location"]),
                    organizer=str(item["organizer"]),
                    starts_at=starts_at,
                    ends_at=ends_at,
                )
            )
    await db.flush()

    for event_key, user_key in DEMO_EVENT_RSVPS:
        eid = event_ids[event_key]
        uid = user_ids[user_key]
        rsvp_exists = await db.execute(
            select(EventRsvp).where(EventRsvp.event_id == eid, EventRsvp.user_id == uid)
        )
        if rsvp_exists.scalar_one_or_none() is None:
            db.add(EventRsvp(event_id=eid, user_id=uid))
    await db.flush()

    for eid in event_ids.values():
        event = await db.get(Event, eid)
        if event is None:
            continue
        count = (
            await db.execute(select(func.count(EventRsvp.user_id)).where(EventRsvp.event_id == eid))
        ).scalar_one()
        event.rsvp_count = int(count)


# Ensure preset chat channels exist and seed welcoming live chat messages
async def _seed_chat(
    db: AsyncSession,
    user_ids: dict[str, uuid.UUID],
    now_utc: datetime,
) -> None:
    slug_to_id: dict[str, uuid.UUID] = {}
    for slug, name, description in PRESET_CHAT_CHANNELS:
        row = await db.execute(select(ChatChannel).where(ChatChannel.slug == slug))
        channel = row.scalar_one_or_none()
        if channel is None:
            channel = ChatChannel(
                id=demo_uuid(f"channel-{slug}"), slug=slug, name=name, description=description
            )
            db.add(channel)
            await db.flush()
        slug_to_id[slug] = channel.id

    for item in DEMO_CHAT_MESSAGES:
        mid = demo_uuid(str(item["key"]))
        if await db.get(ChatMessage, mid) is None:
            db.add(
                ChatMessage(
                    id=mid,
                    channel_id=slug_to_id[str(item["channel_slug"])],
                    sender_id=user_ids[str(item["sender_key"])],
                    content=str(item["content"]),
                    created_at=now_utc - timedelta(minutes=int(item["minutes_ago"])),
                )
            )


# Execute the full idempotent demo seed workflow against an AsyncSession
async def seed_demo_database(
    db: AsyncSession,
    settings: Settings,
    provisioner: UserProvisioner = provision_supabase_demo_users,
) -> dict[str, uuid.UUID]:
    now_utc = datetime.now(UTC)
    user_ids = await provisioner(DEMO_USERS, settings)
    await _seed_profiles(db, user_ids)
    await _seed_posts_and_comments(db, user_ids, now_utc)
    await _seed_events(db, user_ids, now_utc)
    await _seed_chat(db, user_ids, now_utc)
    await db.commit()
    return user_ids


# CLI entrypoint invoked manually or automatically on Render deployment startup
async def run_seed_cli(force: bool = False) -> bool:
    settings = get_settings()
    if not force and not settings.SEED_DEMO_DATA:
        logger.info("SEED_DEMO_DATA is false — skipping demo data seeding.")
        return False
    if not settings.SUPABASE_URL or not settings.SUPABASE_SERVICE_ROLE_KEY:
        logger.warning(
            "SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY is missing — skipping demo seeding."
        )
        return False

    async with AsyncSessionLocal() as session:
        user_ids = await seed_demo_database(session, settings)
        logger.info("CampusBoard demo seed completed for %d demo accounts.", len(user_ids))
    return True


if __name__ == "__main__":
    logging.basicConfig(level=logging.INFO, format="%(levelname)s %(name)s: %(message)s")
    parser = argparse.ArgumentParser(
        description="Idempotently seed CampusBoard demo accounts and data."
    )
    parser.add_argument(
        "--force", action="store_true", help="Run seeding even if SEED_DEMO_DATA=false."
    )
    args = parser.parse_args()
    asyncio.run(run_seed_cli(force=args.force))
