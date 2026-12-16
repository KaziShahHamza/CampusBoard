"""
Alembic Async Migration Environment for CampusBoard.

Connects Alembic to the async SQLAlchemy engine configured in app.core.config
and imports all ORM model metadata so migrations stay synchronized with models.
"""

import asyncio
from logging.config import fileConfig

from alembic import context
from sqlalchemy import pool
from sqlalchemy.engine import Connection
from sqlalchemy.ext.asyncio import async_engine_from_config

import app.models  # noqa: F401
from app.core.config import get_settings
from app.core.database import Base, normalize_database_url

# Alembic Config object providing access to values within alembic.ini
config = context.config

# Configure Python logging from alembic.ini when available
if config.config_file_name is not None:
    fileConfig(config.config_file_name)

# Target SQLAlchemy metadata used for autogenerate support
target_metadata = Base.metadata


# Resolve the async database URL from application settings
def get_database_url() -> str:
    return normalize_database_url(get_settings().DATABASE_URL)


# Run migrations in offline mode emitting SQL without a live DB connection
def run_migrations_offline() -> None:
    url = get_database_url()
    context.configure(
        url=url,
        target_metadata=target_metadata,
        literal_binds=True,
        dialect_opts={"paramstyle": "named"},
    )
    with context.begin_transaction():
        context.run_migrations()


# Execute migration steps synchronously on an active async connection
def do_run_migrations(connection: Connection) -> None:
    context.configure(connection=connection, target_metadata=target_metadata)
    with context.begin_transaction():
        context.run_migrations()


# Run migrations in online mode using an async SQLAlchemy engine
async def run_async_migrations() -> None:
    configuration = config.get_section(config.config_ini_section, {})
    configuration["sqlalchemy.url"] = get_database_url()
    connectable = async_engine_from_config(
        configuration,
        prefix="sqlalchemy.",
        poolclass=pool.NullPool,
    )
    async with connectable.connect() as connection:
        await connection.run_sync(do_run_migrations)
    await connectable.dispose()


# Entrypoint selecting offline vs online migration execution
def run_migrations_online() -> None:
    asyncio.run(run_async_migrations())


if context.is_offline_mode():
    run_migrations_offline()
else:
    run_migrations_online()
