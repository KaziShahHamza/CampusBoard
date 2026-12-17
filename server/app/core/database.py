"""
Async SQLAlchemy 2.0 Database Engine and Session Module.

Configures the async SQLAlchemy engine, session factory, declarative Base class,
reusable timestamp mixin, and FastAPI dependency for per-request DB sessions.
"""

from collections.abc import AsyncGenerator
from datetime import UTC, datetime

from sqlalchemy import DateTime, func
from sqlalchemy.ext.asyncio import (
    AsyncEngine,
    AsyncSession,
    async_sessionmaker,
    create_async_engine,
)
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column

from app.core.config import get_settings


# Declarative base class shared by all CampusBoard ORM models
class Base(DeclarativeBase):
    pass


# Reusable timestamp mixin adding created_at and updated_at columns
class TimestampMixin:
    # UTC timestamp when the record was created
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(UTC),
        server_default=func.now(),
        nullable=False,
    )

    # UTC timestamp when the record was last modified
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(UTC),
        onupdate=lambda: datetime.now(UTC),
        server_default=func.now(),
        nullable=False,
    )


# Normalize PostgreSQL URLs to use the asyncpg driver when needed
def normalize_database_url(raw_url: str) -> str:
    if raw_url.startswith("postgres://"):
        return raw_url.replace("postgres://", "postgresql+asyncpg://", 1)
    if raw_url.startswith("postgresql://"):
        return raw_url.replace("postgresql://", "postgresql+asyncpg://", 1)
    return raw_url


# Build an async SQLAlchemy engine for the configured database URL
def build_engine(database_url: str) -> AsyncEngine:
    normalized_url = normalize_database_url(database_url)
    engine_kwargs: dict[str, object] = {"echo": False, "future": True}
    if normalized_url.startswith("postgresql+asyncpg://"):
        engine_kwargs["pool_pre_ping"] = True
        engine_kwargs["pool_size"] = 5
        engine_kwargs["max_overflow"] = 10
        # Disable asyncpg prepared statement cache for Supabase PgBouncer pooler compatibility
        engine_kwargs["connect_args"] = {"statement_cache_size": 0}
    return create_async_engine(normalized_url, **engine_kwargs)


# Module-level settings and default async engine
_settings = get_settings()
engine: AsyncEngine = build_engine(_settings.DATABASE_URL)

# Async session factory used by FastAPI dependencies and background services
AsyncSessionLocal = async_sessionmaker(
    bind=engine,
    class_=AsyncSession,
    expire_on_commit=False,
    autoflush=False,
)


# FastAPI dependency yielding a scoped async database session per request
async def get_db() -> AsyncGenerator[AsyncSession, None]:
    async with AsyncSessionLocal() as session:
        yield session
