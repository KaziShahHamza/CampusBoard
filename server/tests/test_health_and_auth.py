"""
Healthcheck, Supabase JWT Verification, and RBAC Unit Tests.

Verifies the /health endpoint, valid/expired/tampered/missing Bearer tokens,
optional email domain filtering, admin role guards, and ownership checks.
"""

import uuid
from datetime import timedelta

import pytest
from fastapi import HTTPException
from httpx import AsyncClient

from app.core.config import Settings, get_settings
from app.core.security import ensure_owner_or_admin, require_admin, verify_supabase_jwt
from app.models.profile import Profile
from tests.conftest import make_jwt


# Verify the /health endpoint responds with HTTP 200 and environment metadata
async def test_health_endpoint(client: AsyncClient) -> None:
    response = await client.get("/health")
    assert response.status_code == 200
    assert response.json() == {"status": "ok", "environment": "test"}


# Verify protected endpoints reject requests without an Authorization header
async def test_missing_auth_header_returns_401(client: AsyncClient) -> None:
    response = await client.get("/api/v1/profiles/me")
    assert response.status_code == 401


# Verify expired Supabase JWTs are rejected with HTTP 401
async def test_expired_jwt_returns_401(client: AsyncClient) -> None:
    _, expired_token = make_jwt(expires_delta=timedelta(minutes=-5))
    response = await client.get(
        "/api/v1/profiles/me",
        headers={"Authorization": f"Bearer {expired_token}"},
    )
    assert response.status_code == 401
    assert "expired" in response.json()["detail"].lower()


# Verify tokens signed with the wrong secret are rejected with HTTP 401
async def test_tampered_jwt_returns_401(client: AsyncClient) -> None:
    _, bad_token = make_jwt(secret="wrong-signing-secret-key-32-chars!!")
    response = await client.get(
        "/api/v1/profiles/me",
        headers={"Authorization": f"Bearer {bad_token}"},
    )
    assert response.status_code == 401


# Verify optional ALLOWED_EMAIL_DOMAINS restriction blocks unauthorized domains
def test_email_domain_restriction(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("ALLOWED_EMAIL_DOMAINS", "university.edu,cs.university.edu")
    get_settings.cache_clear()
    try:
        _, allowed_token = make_jwt(email="hamza@university.edu")
        claims = verify_supabase_jwt(allowed_token)
        assert claims.email == "hamza@university.edu"

        _, blocked_token = make_jwt(email="outsider@gmail.com")
        with pytest.raises(HTTPException) as exc_info:
            verify_supabase_jwt(blocked_token)
        assert exc_info.value.status_code == 403
    finally:
        monkeypatch.setenv("ALLOWED_EMAIL_DOMAINS", "")
        get_settings.cache_clear()


# Verify require_admin permits admins and blocks standard students
def test_require_admin_guard() -> None:
    student = Profile(id=uuid.uuid4(), email="s@u.edu", full_name="Student", role="student")
    admin = Profile(id=uuid.uuid4(), email="a@u.edu", full_name="Admin", role="admin")

    assert require_admin(admin).id == admin.id
    with pytest.raises(HTTPException) as exc_info:
        require_admin(student)
    assert exc_info.value.status_code == 403


# Verify ensure_owner_or_admin enforces resource ownership and admin override
def test_ensure_owner_or_admin_guard() -> None:
    owner_id = uuid.uuid4()
    owner = Profile(id=owner_id, email="o@u.edu", full_name="Owner", role="student")
    other = Profile(id=uuid.uuid4(), email="x@u.edu", full_name="Other", role="student")
    admin = Profile(id=uuid.uuid4(), email="a@u.edu", full_name="Admin", role="admin")

    ensure_owner_or_admin(owner_id, owner)
    ensure_owner_or_admin(owner_id, admin)
    with pytest.raises(HTTPException) as exc_info:
        ensure_owner_or_admin(owner_id, other)
    assert exc_info.value.status_code == 403


# Verify tokens with an invalid audience claim are rejected with HTTP 401
async def test_wrong_jwt_audience_returns_401(client: AsyncClient) -> None:
    _, wrong_aud_token = make_jwt(audience="anon")
    response = await client.get(
        "/api/v1/profiles/me",
        headers={"Authorization": f"Bearer {wrong_aud_token}"},
    )
    assert response.status_code == 401


# Verify production settings reject weak JWT secrets and wildcard CORS origins
def test_settings_security_validators() -> None:
    with pytest.raises(ValueError, match="SUPABASE_JWT_SECRET"):
        Settings(ENVIRONMENT="production", SUPABASE_JWT_SECRET="short")

    with pytest.raises(ValueError, match="CORS_ORIGINS"):
        Settings(ENVIRONMENT="development", CORS_ORIGINS="*")
