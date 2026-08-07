"""Database engine and session management via SQLModel."""

from collections.abc import Generator

from sqlmodel import Session, create_engine

from resthub.core.config import settings

engine = create_engine(settings.database_url, echo=False, pool_pre_ping=True)


def get_session() -> Generator[Session]:
    """FastAPI dependency that yields a database session per request."""
    with Session(engine) as session:
        yield session
