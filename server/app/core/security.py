"""
Supabase JWT Verification and RBAC Authorization Guards.

Validates Bearer access tokens issued by Supabase Auth using PyJWT, enforces
audience and optional university email domain restrictions, safely auto-provisions
first-login profiles, and provides reusable Student/Admin and ownership guards.
"""

import uuid
from functools import lru_cache

import jwt
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from jwt import PyJWKClient
from pydantic import BaseModel
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import get_settings
from app.core.database import get_db
from app.models.profile import Profile

# HTTP Bearer security scheme extracting Authorization headers
bearer_scheme = HTTPBearer(auto_error=False)


# Verified identity claims extracted from a Supabase JWT access token
class AuthClaims(BaseModel):
    sub: uuid.UUID
    email: str
    full_name: str | None = None


# Cached JWKS client for verifying Supabase ECC (ES256) / RSA (RS256) JWTs
@lru_cache(maxsize=4)
def _get_jwks_client(jwks_url: str) -> PyJWKClient:
    return PyJWKClient(jwks_url, cache_keys=True)


# Verify a raw Supabase JWT string and return typed identity claims
def verify_supabase_jwt(token: str) -> AuthClaims:
    settings = get_settings()
    try:
        header = jwt.get_unverified_header(token)
        alg = str(header.get("alg", "HS256"))
        if alg in ("ES256", "RS256") and settings.SUPABASE_URL:
            jwks_url = f"{settings.SUPABASE_URL.rstrip('/')}/auth/v1/.well-known/jwks.json"
            signing_key = _get_jwks_client(jwks_url).get_signing_key_from_jwt(token)
            payload = jwt.decode(
                token,
                signing_key.key,
                algorithms=[alg],
                audience=settings.SUPABASE_JWT_AUDIENCE,
                options={"require": ["sub", "exp", "aud"]},
            )
        else:
            payload = jwt.decode(
                token,
                settings.SUPABASE_JWT_SECRET,
                algorithms=["HS256"],
                audience=settings.SUPABASE_JWT_AUDIENCE,
                options={"require": ["sub", "exp", "aud"]},
            )
    except jwt.ExpiredSignatureError as exc:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication token has expired.",
        ) from exc
    except jwt.InvalidTokenError as exc:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid authentication token.",
        ) from exc

    # Extract and validate UUID subject and email claims
    raw_sub = payload.get("sub")
    email = payload.get("email")
    if not raw_sub or not email or not isinstance(email, str) or "@" not in email:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Token is missing required identity claims.",
        )

    try:
        user_id = uuid.UUID(str(raw_sub))
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Token subject is not a valid UUID.",
        ) from exc

    # Enforce optional university email domain restriction when configured
    allowed_domains = settings.allowed_email_domains_set
    if allowed_domains:
        email_domain = email.rsplit("@", 1)[-1].lower()
        if email_domain not in allowed_domains:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Only authorized university email domains are allowed.",
            )

    # Extract optional display name from Supabase user_metadata
    user_metadata = payload.get("user_metadata") or {}
    full_name = None
    if isinstance(user_metadata, dict):
        raw_name = user_metadata.get("full_name") or user_metadata.get("name")
        if isinstance(raw_name, str) and raw_name.strip():
            full_name = raw_name.strip()[:120]

    return AuthClaims(sub=user_id, email=email.lower(), full_name=full_name)


# FastAPI dependency extracting and validating Bearer JWT claims
def get_current_claims(
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
) -> AuthClaims:
    if credentials is None or credentials.scheme.lower() != "bearer":
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Missing or invalid Bearer authentication header.",
        )
    return verify_supabase_jwt(credentials.credentials)


# Load an existing Profile by verified claims or safely auto-provision on first login
async def load_or_provision_profile(claims: AuthClaims, db: AsyncSession) -> Profile:
    result = await db.execute(select(Profile).where(Profile.id == claims.sub))
    profile = result.scalar_one_or_none()
    if profile is not None:
        return profile

    # Derive a safe fallback display name from email prefix on first login
    default_name = claims.full_name or claims.email.split("@", 1)[0][:120]
    profile = Profile(
        id=claims.sub,
        email=claims.email,
        full_name=default_name,
        role="student",
        onboarding_completed=False,
    )
    db.add(profile)
    try:
        await db.commit()
        await db.refresh(profile)
        return profile
    except IntegrityError:
        # Handle concurrent first-login race condition cleanly
        await db.rollback()
        retry_result = await db.execute(select(Profile).where(Profile.id == claims.sub))
        existing = retry_result.scalar_one_or_none()
        if existing is not None:
            return existing
        raise


# FastAPI dependency loading or auto-provisioning the authenticated user's Profile
async def get_current_user(
    claims: AuthClaims = Depends(get_current_claims),
    db: AsyncSession = Depends(get_db),
) -> Profile:
    return await load_or_provision_profile(claims, db)


# FastAPI dependency restricting an endpoint strictly to Admin users
def require_admin(current_user: Profile = Depends(get_current_user)) -> Profile:
    if current_user.role != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Admin privileges are required for this action.",
        )
    return current_user


# Enforce that the current user owns a resource or holds the admin role
def ensure_owner_or_admin(owner_id: uuid.UUID, current_user: Profile) -> None:
    if owner_id != current_user.id and current_user.role != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You do not have permission to modify this resource.",
        )
