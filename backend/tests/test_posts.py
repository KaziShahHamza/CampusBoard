"""
Posts and Complain Board Integration Tests for CampusBoard.

Verifies post CRUD, dual-layer moderation enforcement, anonymous complaint
privacy (no author UUID/name leakage), pagination/filtering/search/sorting,
voting, solve toggle RBAC, and admin-only announcement pinning.
"""

import json
import uuid
from datetime import UTC, datetime, timedelta

from httpx import AsyncClient
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.post import Post
from app.models.profile import Profile
from tests.conftest import make_jwt


# Helper to mint headers and optionally promote a test user to admin in the DB
async def _auth_headers(
    client: AsyncClient,
    db_session: AsyncSession,
    *,
    email: str,
    full_name: str = "Campus User",
    is_admin: bool = False,
) -> tuple[uuid.UUID, dict[str, str]]:
    user_id, token = make_jwt(email=email, full_name=full_name)
    headers = {"Authorization": f"Bearer {token}"}
    # Auto-provision profile via /profiles/me
    resp = await client.get("/api/v1/profiles/me", headers=headers)
    assert resp.status_code == 200
    if is_admin:
        row = await db_session.execute(select(Profile).where(Profile.id == user_id))
        profile = row.scalar_one()
        profile.role = "admin"
        await db_session.commit()
    return user_id, headers


# Verify creating a discussion post and enforcing moderation on English/Banglish slang
async def test_create_post_and_moderation_enforcement(
    client: AsyncClient,
    db_session: AsyncSession,
) -> None:
    user_id, headers = await _auth_headers(
        client, db_session, email="alice@campus.edu", full_name="Alice Rahman"
    )

    # Clean post succeeds
    ok_resp = await client.post(
        "/api/v1/posts",
        headers=headers,
        json={
            "board_type": "discussion",
            "title": "Study group for Algorithms",
            "body": "Anyone meeting in the central library tomorrow at 3 PM?",
            "category": "academic",
            "department": "CSE",
        },
    )
    assert ok_resp.status_code == 201
    data = ok_resp.json()
    assert data["board_type"] == "discussion"
    assert data["author"]["id"] == str(user_id)
    assert data["author_display_name"] == "Alice Rahman"
    assert data["is_owner"] is True
    assert data["vote_score"] == 0
    assert data["user_vote"] == 0

    # English profanity is blocked with HTTP 400 and MODERATION_BLOCKED
    en_bad = await client.post(
        "/api/v1/posts",
        headers=headers,
        json={
            "board_type": "discussion",
            "title": "Lab schedule",
            "body": "This schedule is total bullshit and fucking terrible.",
            "category": "academic",
            "department": "CSE",
        },
    )
    assert en_bad.status_code == 400
    assert en_bad.json()["detail"]["code"] == "MODERATION_BLOCKED"

    # Banglish slang is blocked with HTTP 400 and MODERATION_BLOCKED
    bn_bad = await client.post(
        "/api/v1/posts",
        headers=headers,
        json={
            "board_type": "complaint",
            "title": "Hostel noise",
            "body": "Ei bokachoda gulo raat 3 tay gan chalay.",
            "category": "hostel",
            "department": "CSE",
            "is_anonymous": True,
        },
    )
    assert bn_bad.status_code == 400
    assert bn_bad.json()["detail"]["code"] == "MODERATION_BLOCKED"


# Verify anonymity is forbidden on discussions and strictly redacted on complaints
async def test_anonymous_complaint_privacy_and_scope(
    client: AsyncClient,
    db_session: AsyncSession,
) -> None:
    author_id, author_headers = await _auth_headers(
        client, db_session, email="secret.author@campus.edu", full_name="Secret Author"
    )
    _, peer_headers = await _auth_headers(
        client, db_session, email="peer@campus.edu", full_name="Peer Student"
    )
    _, admin_headers = await _auth_headers(
        client, db_session, email="admin@campus.edu", full_name="Campus Admin", is_admin=True
    )

    # Anonymous discussion must be rejected by Pydantic validation
    bad_anon = await client.post(
        "/api/v1/posts",
        headers=author_headers,
        json={
            "board_type": "discussion",
            "title": "Anonymous discussion attempt",
            "body": "Trying to hide my identity on the discussion feed.",
            "category": "general",
            "department": "EEE",
            "is_anonymous": True,
        },
    )
    assert bad_anon.status_code == 422

    # Anonymous complaint succeeds and redacts author for everyone
    created = await client.post(
        "/api/v1/posts",
        headers=author_headers,
        json={
            "board_type": "complaint",
            "title": "Broken AC in Room 402",
            "body": "The classroom AC has been leaking water all week.",
            "category": "hostel",
            "department": "EEE",
            "is_anonymous": True,
        },
    )
    assert created.status_code == 201
    post_id = created.json()["id"]
    assert created.json()["author"] is None
    assert created.json()["author_display_name"] == "Anonymous Student"
    assert created.json()["is_owner"] is True

    # Neither peer nor admin responses may leak the author's UUID, name, or email
    for viewer_headers in (peer_headers, admin_headers):
        detail = await client.get(f"/api/v1/posts/{post_id}", headers=viewer_headers)
        assert detail.status_code == 200
        body = detail.json()
        assert body["author"] is None
        assert body["author_display_name"] == "Anonymous Student"
        assert body["is_owner"] is False
        serialized = json.dumps(body)
        assert str(author_id) not in serialized
        assert "Secret Author" not in serialized
        assert "secret.author@campus.edu" not in serialized


# Verify pagination, filtering, LIKE search escaping, sorting, and pinned ordering
async def test_posts_pagination_filtering_and_sorting(
    client: AsyncClient,
    db_session: AsyncSession,
) -> None:
    author_id, headers = await _auth_headers(
        client, db_session, email="feeder@campus.edu", full_name="Feed Tester"
    )
    now = datetime.now(UTC)

    # Seed posts covering different boards, departments, timestamps, scores, and pin state
    seeded = [
        Post(
            id=uuid.uuid4(),
            author_id=author_id,
            board_type="discussion",
            title="Pinned Campus Notice",
            body="Welcome to the new semester.",
            category="general",
            department="CSE",
            is_pinned=True,
            vote_score=1,
            comment_count=0,
            created_at=now - timedelta(days=10),
        ),
        Post(
            id=uuid.uuid4(),
            author_id=author_id,
            board_type="discussion",
            title="100% Wi-Fi outage in Lab 2",
            body="Ethernet works but Wi-Fi drops constantly.",
            category="it",
            department="CSE",
            vote_score=15,
            comment_count=4,
            created_at=now - timedelta(hours=2),
        ),
        Post(
            id=uuid.uuid4(),
            author_id=author_id,
            board_type="complaint",
            title="Bus route delay",
            body="Morning shuttle arrived 40 minutes late.",
            category="transport",
            department="BBA",
            is_solved=True,
            vote_score=8,
            comment_count=9,
            created_at=now - timedelta(days=40),
        ),
    ]
    db_session.add_all(seeded)
    await db_session.commit()

    # Pinned post stays first even when sorting by top vote_score
    top_resp = await client.get("/api/v1/posts?sort=top&limit=2&page=1", headers=headers)
    assert top_resp.status_code == 200
    top_data = top_resp.json()
    assert top_data["total"] == 3
    assert top_data["total_pages"] == 2
    assert top_data["has_next"] is True
    assert top_data["items"][0]["title"] == "Pinned Campus Notice"
    assert top_data["items"][1]["title"] == "100% Wi-Fi outage in Lab 2"

    # Search with literal '%' must match only the post containing '100%'
    search_resp = await client.get("/api/v1/posts?search=100%25", headers=headers)
    assert search_resp.status_code == 200
    assert search_resp.json()["total"] == 1
    assert search_resp.json()["items"][0]["title"] == "100% Wi-Fi outage in Lab 2"

    # Filter by board_type, department, is_solved, and timeframe
    comp_resp = await client.get(
        "/api/v1/posts?board_type=complaint&department=bba&is_solved=true",
        headers=headers,
    )
    assert comp_resp.status_code == 200
    assert comp_resp.json()["total"] == 1
    assert comp_resp.json()["items"][0]["category"] == "transport"

    recent_resp = await client.get("/api/v1/posts?timeframe=24h", headers=headers)
    assert recent_resp.status_code == 200
    assert recent_resp.json()["total"] == 1


# Verify voting (+1/-1/0), solve toggle RBAC, admin-only pin, and delete RBAC
async def test_voting_solve_pin_and_delete_rbac(
    client: AsyncClient,
    db_session: AsyncSession,
) -> None:
    _, author_headers = await _auth_headers(
        client, db_session, email="owner@campus.edu", full_name="Owner Student"
    )
    _, other_headers = await _auth_headers(
        client, db_session, email="other@campus.edu", full_name="Other Student"
    )
    _, admin_headers = await _auth_headers(
        client, db_session, email="mod@campus.edu", full_name="Campus Admin", is_admin=True
    )

    create_resp = await client.post(
        "/api/v1/posts",
        headers=author_headers,
        json={
            "board_type": "complaint",
            "title": "Library projector flickering",
            "body": "Seminar room 2 projector needs a new HDMI cable.",
            "category": "it",
            "department": "CSE",
        },
    )
    assert create_resp.status_code == 201
    post_id = create_resp.json()["id"]

    # Upvote, switch to downvote, second user upvotes, then first clears vote
    vote_url = f"/api/v1/posts/{post_id}/vote"
    v1 = await client.post(vote_url, headers=author_headers, json={"value": 1})
    assert v1.status_code == 200 and v1.json()["vote_score"] == 1

    v2 = await client.post(vote_url, headers=author_headers, json={"value": -1})
    assert v2.status_code == 200 and v2.json()["vote_score"] == -1

    v3 = await client.post(vote_url, headers=other_headers, json={"value": 1})
    assert v3.status_code == 200 and v3.json()["vote_score"] == 0

    v4 = await client.post(vote_url, headers=author_headers, json={"value": 0})
    assert v4.status_code == 200 and v4.json()["vote_score"] == 1

    # Other student cannot solve or pin or delete
    other_solve = await client.patch(f"/api/v1/posts/{post_id}/solve", headers=other_headers)
    assert other_solve.status_code == 403
    author_pin = await client.patch(f"/api/v1/posts/{post_id}/pin", headers=author_headers)
    assert author_pin.status_code == 403
    other_del = await client.delete(f"/api/v1/posts/{post_id}", headers=other_headers)
    assert other_del.status_code == 403

    # Author can toggle solved; admin can pin and delete
    solve_resp = await client.patch(f"/api/v1/posts/{post_id}/solve", headers=author_headers)
    assert solve_resp.status_code == 200 and solve_resp.json()["is_solved"] is True

    pin_resp = await client.patch(f"/api/v1/posts/{post_id}/pin", headers=admin_headers)
    assert pin_resp.status_code == 200 and pin_resp.json()["is_pinned"] is True

    del_resp = await client.delete(f"/api/v1/posts/{post_id}", headers=admin_headers)
    assert del_resp.status_code == 204

    missing_resp = await client.get(f"/api/v1/posts/{post_id}", headers=admin_headers)
    assert missing_resp.status_code == 404
