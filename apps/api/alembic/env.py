"""Alembic environment — wired to ``Settings.database_url`` from the app config.

Runs migrations against the same SQLAlchemy URL the application uses, so the
migrated schema always matches what ``core/db.py`` connects to. ``resthub`` is
importable here because ``uv run`` installs the package in editable mode.
"""

from logging.config import fileConfig

from alembic import context
from sqlalchemy import engine_from_config, pool
from sqlmodel import SQLModel

import resthub.models.menu  # noqa: F401  # register the catalog tables on metadata
from resthub.core.config import get_settings

config = context.config

# Reconstitute the URL from the app's Settings instead of hardcoding it, so
# migrations and the application always agree on the database (spec: env.py
# wired to Settings.database_url).
settings = get_settings()
config.set_main_option("sqlalchemy.url", settings.database_url)

if config.config_file_name is not None:
    fileConfig(config.config_file_name)

target_metadata = SQLModel.metadata


def run_migrations_offline() -> None:
    """Run migrations in 'offline' mode: emit SQL to stdout, no live DB needed."""
    url = config.get_main_option("sqlalchemy.url")
    context.configure(
        url=url,
        target_metadata=target_metadata,
        literal_binds=True,
        dialect_opts={"paramstyle": "named"},
    )

    with context.begin_transaction():
        context.run_migrations()


def run_migrations_online() -> None:
    """Run migrations in 'online' mode: connect to the engine and apply."""
    connectable = engine_from_config(
        config.get_section(config.config_ini_section, {}),
        prefix="sqlalchemy.",
        poolclass=pool.NullPool,
    )

    with connectable.connect() as connection:
        context.configure(connection=connection, target_metadata=target_metadata)

        with context.begin_transaction():
            context.run_migrations()


if context.is_offline_mode():
    run_migrations_offline()
else:
    run_migrations_online()
