"""
Profile Endpoints Integration Tests.

Verifies automatic first-login profile provisioning, onboarding validation,
role-escalation prevention, HTTPS avatar URL validation, and public profile
privacy (no email leakage and no anonymous complaints exposed).
"""

import uuid

import pytest
from httpx import AsyncClient
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import get_settings
from app.models.comment import Comment
from app.models.post import Post
from tests.conftest import make_jwt


# Verify GET /profiles/me auto-provisions a student profile on first login
async def test_get_my_profile_auto_provisions_student(client: AsyncClient) -> None:
    user_id, token = make_jwt(email="hamza@campus.edu", full_name="Kazi Hamza")
    response = await client.get(
        "/api/v1/profiles/me",
        headers={"Authorization": f"Bearer {token}"},
    )
    assert response.status_code == 200
    body = response.json()
    assert body["id"] == str(user_id)
    assert body["email"] == "hamza@campus.edu"
    assert body["full_name"] == "Kazi Hamza"
    assert body["role"] == "student"
    assert body["onboarding_completed"] is False


# Verify PATCH /profiles/me completes onboarding and enforces department presence
async def test_update_my_profile_onboarding_and_validation(client: AsyncClient) -> None:
    _, token = make_jwt(email="rahim@campus.edu", full_name="Rahim Uddin")
    headers = {"Authorization": f"Bearer {token}"}

    # Completing onboarding without a department must fail with 422
    bad_resp = await client.patch(
        "/api/v1/profiles/me",
        headers=headers,
        json={"onboarding_completed": True},
    )
    assert bad_resp.status_code == 422

    # Completing onboarding with department, batch, bio, and HTTPS avatar succeeds
    ok_resp = await client.patch(
        "/api/v1/profiles/me",
        headers=headers,
        json={
            "full_name": "Rahim Uddin",
            "department": "CSE",
            "batch": "Batch 2024",
            "bio": "Backend enthusiast",
            "avatar_url": "https://example.supabase.co/storage/v1/object/public/avatars/a.png",
            "onboarding_completed": True,
        },
    )
    assert ok_resp.status_code == 200
    data = ok_resp.json()
    assert data["department"] == "CSE"
    assert data["batch"] == "Batch 2024"
    assert data["onboarding_completed"] is True


# Verify PATCH /profiles/me rejects role escalation and non-HTTPS avatar URLs
async def test_update_my_profile_rejects_role_and_insecure_avatar(client: AsyncClient) -> None:
    _, token = make_jwt(email="attacker@campus.edu")
    headers = {"Authorization": f"Bearer {token}"}

    role_resp = await client.patch(
        "/api/v1/profiles/me",
        headers=headers,
        json={"role": "admin"},
    )
    assert role_resp.status_code == 422

    avatar_resp = await client.patch(
        "/api/v1/profiles/me",
        headers=headers,
        json={"avatar_url": "javascript:alert(1)"},
    )
    assert avatar_resp.status_code == 422


# Verify GET /profiles/{user_id} hides email and excludes anonymous complaints
async def test_public_profile_hides_email_and_anonymous_posts(
    client: AsyncClient,
    db_session: AsyncSession,
) -> None:
    target_id, target_token = make_jwt(email="sara@campus.edu", full_name="Sara Khan")
    _, viewer_token = make_jwt(email="viewer@campus.edu", full_name="Viewer")

    # Auto-provision target user via /me
    me_resp = await client.get(
        "/api/v1/profiles/me",
        headers={"Authorization": f"Bearer {target_token}"},
    )
    assert me_resp.status_code == 200

    # Insert one public post, one anonymous complaint, and one comment
    public_post = Post(
        id=uuid.uuid4(),
        author_id=target_id,
        board_type="discussion",
        title="Exam schedule update",
        body="Midterms start next Sunday.",
        category="academic",
        department="CSE",
        is_anonymous=False,
    )
    anon_complaint = Post(
        id=uuid.uuid4(),
        author_id=target_id,
        board_type="complaint",
        title="Secret hostel issue",
        body="Water supply is broken on floor 4.",
        category="hostel",
        department="CSE",
        is_anonymous=True,
    )
    comment = Comment(
        id=uuid.uuid4(),
        post_id=public_post.id,
        author_id=target_id,
        body="Confirmed with department office.",
    )
    db_session.add_all([public_post, anon_complaint, comment])
    await db_session.commit()

    # Fetch target user's public profile as another student
    resp = await client.get(
        f"/api/v1/profiles/{target_id}",
        headers={"Authorization": f"Bearer {viewer_token}"},
    )
    assert resp.status_code == 200
    payload = resp.json()
    assert "email" not in payload
    assert payload["full_name"] == "Sara Khan"
    assert len(payload["posts"]) == 1
    assert payload["posts"][0]["title"] == "Exam schedule update"
    assert len(payload["comments"]) == 1
    assert payload["comments"][0]["body"] == "Confirmed with department office."


# Verify GET /profiles/{user_id} returns 404 for unknown user IDs
async def test_public_profile_not_found(client: AsyncClient) -> None:
    _, viewer_token = make_jwt(email="viewer2@campus.edu")
    resp = await client.get(
        f"/api/v1/profiles/{uuid.uuid4()}",
        headers={"Authorization": f"Bearer {viewer_token}"},
    )
    assert resp.status_code == 404


# Verify avatar_url must match the user's Supabase Storage prefix when configured
async def test_avatar_url_restricted_to_user_supabase_bucket(
    client: AsyncClient,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    monkeypatch.setenv("SUPABASE_URL", "https://proj.supabase.co")
    get_settings.cache_clear()
    try:
        user_id, token = make_jwt(email="avatar@campus.edu")
        headers = {"Authorization": f"Bearer {token}"}

        # External URL must be rejected
        bad_resp = await client.patch(
            "/api/v1/profiles/me",
            headers=headers,
            json={"avatar_url": "https://evil.example.com/tracker.png"},
        )
        assert bad_resp.status_code == 422

        # User-scoped Supabase avatars URL must succeed
        valid_url = f"https://proj.supabase.co/storage/v1/object/public/avatars/{user_id}/me.png"
        ok_resp = await client.patch(
            "/api/v1/profiles/me",
            headers=headers,
            json={"avatar_url": valid_url},
        )
        assert ok_resp.status_code == 200
        assert ok_resp.json()["avatar_url"] == valid_url
    finally:
        monkeypatch.setenv("SUPABASE_URL", "")
        get_settings.cache_clear()
