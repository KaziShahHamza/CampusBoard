"""
Comments and Upcoming Events Integration Tests for CampusBoard.

Verifies 1-level nested comments, moderation on comments, cascade reply deletion
with comment_count synchronization, admin-only event CRUD, upcoming/past scope
filtering, and student RSVP toggling.
"""

import uuid
from datetime import UTC, datetime, timedelta

from httpx import AsyncClient
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.profile import Profile
from tests.conftest import make_jwt


# Helper to provision a test user and optionally grant admin privileges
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
    resp = await client.get("/api/v1/profiles/me", headers=headers)
    assert resp.status_code == 200
    if is_admin:
        row = await db_session.execute(select(Profile).where(Profile.id == user_id))
        profile = row.scalar_one()
        profile.role = "admin"
        await db_session.commit()
    return user_id, headers


# Verify 1-level nested comments, moderation blocking, and cascade delete count sync
async def test_comments_nesting_moderation_and_delete(
    client: AsyncClient,
    db_session: AsyncSession,
) -> None:
    _, author_headers = await _auth_headers(
        client, db_session, email="c.author@campus.edu", full_name="Comment Author"
    )
    _, replier_headers = await _auth_headers(
        client, db_session, email="c.replier@campus.edu", full_name="Comment Replier"
    )
    _, admin_headers = await _auth_headers(
        client, db_session, email="c.admin@campus.edu", full_name="Comment Admin", is_admin=True
    )

    # Create two posts to also verify cross-post reply rejection
    post_a = (
        await client.post(
            "/api/v1/posts",
            headers=author_headers,
            json={
                "board_type": "discussion",
                "title": "Campus Hackathon Teams",
                "body": "Looking for a frontend teammate for Friday's hackathon.",
                "category": "campus_life",
                "department": "CSE",
            },
        )
    ).json()
    post_b = (
        await client.post(
            "/api/v1/posts",
            headers=author_headers,
            json={
                "board_type": "discussion",
                "title": "Math 201 Notes",
                "body": "Sharing linear algebra lecture notes.",
                "category": "academic",
                "department": "CSE",
            },
        )
    ).json()

    # Slang comment must be rejected with HTTP 400
    slang_resp = await client.post(
        f"/api/v1/posts/{post_a['id']}/comments",
        headers=replier_headers,
        json={"body": "You are such a bastard"},
    )
    assert slang_resp.status_code == 400
    assert slang_resp.json()["detail"]["code"] == "MODERATION_BLOCKED"

    # Top-level comment succeeds
    top_resp = await client.post(
        f"/api/v1/posts/{post_a['id']}/comments",
        headers=author_headers,
        json={"body": "I can help with React and Tailwind!"},
    )
    assert top_resp.status_code == 201
    top_id = top_resp.json()["id"]

    # 1-level reply succeeds
    reply_resp = await client.post(
        f"/api/v1/posts/{post_a['id']}/comments",
        headers=replier_headers,
        json={"body": "Awesome, let's team up!", "parent_id": top_id},
    )
    assert reply_resp.status_code == 201
    reply_id = reply_resp.json()["id"]

    # 2-level nested reply must be rejected with HTTP 400
    deep_resp = await client.post(
        f"/api/v1/posts/{post_a['id']}/comments",
        headers=author_headers,
        json={"body": "Nested too deep", "parent_id": reply_id},
    )
    assert deep_resp.status_code == 400

    # Cross-post parent_id must be rejected with HTTP 404
    cross_resp = await client.post(
        f"/api/v1/posts/{post_b['id']}/comments",
        headers=replier_headers,
        json={"body": "Wrong post parent", "parent_id": top_id},
    )
    assert cross_resp.status_code == 404

    # List comments returns 1 top-level comment with 1 nested reply and total=2
    list_resp = await client.get(f"/api/v1/posts/{post_a['id']}/comments", headers=replier_headers)
    assert list_resp.status_code == 200
    list_data = list_resp.json()
    assert list_data["total"] == 2
    assert len(list_data["items"]) == 1
    assert len(list_data["items"][0]["replies"]) == 1
    assert list_data["items"][0]["replies"][0]["is_owner"] is True

    # Post comment_count reflects both top-level and reply
    post_detail = (await client.get(f"/api/v1/posts/{post_a['id']}", headers=author_headers)).json()
    assert post_detail["comment_count"] == 2

    # Non-owner student cannot delete another student's comment
    forbid_del = await client.delete(f"/api/v1/comments/{top_id}", headers=replier_headers)
    assert forbid_del.status_code == 403

    # Admin deleting top-level comment removes child reply and resets comment_count to 0
    admin_del = await client.delete(f"/api/v1/comments/{top_id}", headers=admin_headers)
    assert admin_del.status_code == 204

    post_after = (await client.get(f"/api/v1/posts/{post_a['id']}", headers=author_headers)).json()
    assert post_after["comment_count"] == 0
    empty_comments = (
        await client.get(f"/api/v1/posts/{post_a['id']}/comments", headers=author_headers)
    ).json()
    assert empty_comments["total"] == 0


# Verify open event creation, creator-or-admin RBAC, scopes, and student RSVP toggling
async def test_events_open_creation_creator_or_admin_rbac_and_rsvp(
    client: AsyncClient,
    db_session: AsyncSession,
) -> None:
    student1_id, student1_headers = await _auth_headers(
        client, db_session, email="s1@campus.edu", full_name="Student One"
    )
    _, student2_headers = await _auth_headers(
        client, db_session, email="s2@campus.edu", full_name="Student Two"
    )
    _, admin_headers = await _auth_headers(
        client, db_session, email="e.admin@campus.edu", full_name="Event Admin", is_admin=True
    )

    now = datetime.now(UTC)
    future_start = (now + timedelta(days=3)).isoformat()
    future_end = (now + timedelta(days=3, hours=2)).isoformat()
    past_start = (now - timedelta(days=5)).isoformat()

    # Any authenticated student can create an event without moderation
    student_create = await client.post(
        "/api/v1/events",
        headers=student1_headers,
        json={
            "title": "Student Study Jam",
            "description": "Peer-led exam prep session for CSE and EEE students.",
            "location": "Library Room 204",
            "organizer": "CSE Study Group",
            "starts_at": future_start,
            "ends_at": future_end,
        },
    )
    assert student_create.status_code == 201
    student_event_id = student_create.json()["id"]
    assert student_create.json()["created_by"] == str(student1_id)

    # Another student (non-creator, non-admin) cannot edit or delete student1's event
    assert (
        await client.patch(
            f"/api/v1/events/{student_event_id}",
            headers=student2_headers,
            json={"location": "Hacked Room"},
        )
    ).status_code == 403
    assert (
        await client.delete(f"/api/v1/events/{student_event_id}", headers=student2_headers)
    ).status_code == 403

    # Creator student can edit their own event
    creator_patch = await client.patch(
        f"/api/v1/events/{student_event_id}",
        headers=student1_headers,
        json={"location": "Library Room 305"},
    )
    assert creator_patch.status_code == 200
    assert creator_patch.json()["location"] == "Library Room 305"

    # Admin can delete another student's event
    admin_del_student_event = await client.delete(
        f"/api/v1/events/{student_event_id}", headers=admin_headers
    )
    assert admin_del_student_event.status_code == 204

    # Admin creates an upcoming event and a past event
    upcoming_resp = await client.post(
        "/api/v1/events",
        headers=admin_headers,
        json={
            "title": "AI Research Symposium",
            "description": "Talks on applied machine learning by CSE faculty.",
            "location": "Main Auditorium",
            "organizer": "CSE Department",
            "starts_at": future_start,
            "ends_at": future_end,
        },
    )
    assert upcoming_resp.status_code == 201
    event_id = upcoming_resp.json()["id"]

    past_resp = await client.post(
        "/api/v1/events",
        headers=admin_headers,
        json={
            "title": "Orientation Week",
            "description": "Welcome ceremony for Fall intake.",
            "location": "Central Field",
            "organizer": "Student Affairs",
            "starts_at": past_start,
        },
    )
    assert past_resp.status_code == 201

    # Non-creator student cannot update or delete an admin's event
    assert (
        await client.patch(
            f"/api/v1/events/{event_id}",
            headers=student1_headers,
            json={"location": "Hacked Room"},
        )
    ).status_code == 403
    assert (
        await client.delete(f"/api/v1/events/{event_id}", headers=student1_headers)
    ).status_code == 403

    # Admin update rejects invalid ends_at <= starts_at, accepts valid location update
    bad_patch = await client.patch(
        f"/api/v1/events/{event_id}",
        headers=admin_headers,
        json={"ends_at": (now + timedelta(days=2)).isoformat()},
    )
    assert bad_patch.status_code == 422

    ok_patch = await client.patch(
        f"/api/v1/events/{event_id}",
        headers=admin_headers,
        json={"location": "Auditorium Hall B"},
    )
    assert ok_patch.status_code == 200
    assert ok_patch.json()["location"] == "Auditorium Hall B"

    # Students toggle RSVP and verify rsvp_count + is_rsvped in listing
    r1 = await client.post(f"/api/v1/events/{event_id}/rsvp", headers=student1_headers)
    assert r1.status_code == 200 and r1.json() == {
        "event_id": event_id,
        "rsvp_count": 1,
        "is_rsvped": True,
    }
    r2 = await client.post(f"/api/v1/events/{event_id}/rsvp", headers=student2_headers)
    assert r2.status_code == 200 and r2.json()["rsvp_count"] == 2

    upcoming_list = await client.get("/api/v1/events?scope=upcoming", headers=student1_headers)
    assert upcoming_list.status_code == 200
    assert upcoming_list.json()["total"] == 1
    assert upcoming_list.json()["items"][0]["is_rsvped"] is True
    assert upcoming_list.json()["items"][0]["rsvp_count"] == 2

    # Toggle student1 RSVP off
    r1_off = await client.post(f"/api/v1/events/{event_id}/rsvp", headers=student1_headers)
    assert r1_off.status_code == 200 and r1_off.json()["rsvp_count"] == 1
    assert r1_off.json()["is_rsvped"] is False

    # Past scope returns only past events
    past_list = await client.get("/api/v1/events?scope=past", headers=student1_headers)
    assert past_list.status_code == 200
    assert past_list.json()["total"] == 1
    assert past_list.json()["items"][0]["title"] == "Orientation Week"

    # Admin deletes event
    del_resp = await client.delete(f"/api/v1/events/{event_id}", headers=admin_headers)
    assert del_resp.status_code == 204
