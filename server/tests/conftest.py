"""
Shared Pytest Fixtures for CampusBoard Backend Tests.

Configures an isolated in-memory SQLite async database per test, overrides the
FastAPI get_db dependency, and provides helpers to mint valid/expired Supabase JWTs.
"""

import os
import uuid
from collections.abc import AsyncGenerator
from datetime import UTC, datetime, timedelta

import jwt
import pytest
from httpx import ASGITransport, AsyncClient
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine

# Configure deterministic test environment variables before importing app settings
TEST_JWT_SECRET = "campusboard-test-jwt-secret-key-32-chars-min"
os.environ["ENVIRONMENT"] = "test"
os.environ["DATABASE_URL"] = "sqlite+aiosqlite:///:memory:"
os.environ["SUPABASE_JWT_SECRET"] = TEST_JWT_SECRET
os.environ["ALLOWED_EMAIL_DOMAINS"] = ""

import app.models  # noqa: E402, F401
from app.core.config import get_settings  # noqa: E402
from app.core.database import Base, get_db  # noqa: E402
from app.core.rate_limit import limiter  # noqa: E402
from app.main import create_app  # noqa: E402


# Mint a signed HS256 Supabase-compatible JWT for test requests
def make_jwt(
    user_id: uuid.UUID | None = None,
    email: str = "student@campus.edu",
    full_name: str | None = "Test Student",
    expires_delta: timedelta = timedelta(hours=1),
    secret: str = TEST_JWT_SECRET,
    audience: str = "authenticated",
) -> tuple[uuid.UUID, str]:
    uid = user_id or uuid.uuid4()
    now = datetime.now(UTC)
    payload: dict[str, object] = {
        "sub": str(uid),
        "email": email,
        "aud": audience,
        "iat": int(now.timestamp()),
        "exp": int((now + expires_delta).timestamp()),
        "user_metadata": {"full_name": full_name} if full_name else {},
    }
    token = jwt.encode(payload, secret, algorithm="HS256")
    return uid, token


# Yield an isolated async SQLite database session per test function
@pytest.fixture
async def db_session() -> AsyncGenerator[AsyncSession, None]:
    engine = create_async_engine("sqlite+aiosqlite:///:memory:", future=True)
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)

    session_factory = async_sessionmaker(
        bind=engine,
        class_=AsyncSession,
        expire_on_commit=False,
        autoflush=False,
    )
    async with session_factory() as session:
        yield session

    await engine.dispose()


# Yield an AsyncClient wired to the FastAPI app and isolated test database
@pytest.fixture
async def client(db_session: AsyncSession) -> AsyncGenerator[AsyncClient, None]:
    get_settings.cache_clear()
    limiter.reset()
    application = create_app()

    # Override FastAPI DB dependency to reuse the test's in-memory session
    async def override_get_db() -> AsyncGenerator[AsyncSession, None]:
        yield db_session

    application.dependency_overrides[get_db] = override_get_db
    transport = ASGITransport(app=application)
    async with AsyncClient(transport=transport, base_url="http://testserver") as async_client:
        yield async_client
    application.dependency_overrides.clear()
