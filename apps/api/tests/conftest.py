"""Shared fixtures: in-memory SQLite session override, TestClient, catalog builders."""

import os

# Point the app's DB layer at SQLite BEFORE any `resthub` import: core/db.py
# builds its engine from settings at import time, and the default PostgreSQL
# DSN would otherwise require an external driver the test env does not have.
# core/db.py itself stays untouched; tests override `get_session` below.
os.environ.setdefault("DATABASE_URL", "sqlite://")

from collections.abc import Generator
from decimal import Decimal

import pytest
from fastapi.testclient import TestClient
from sqlmodel import Session, SQLModel, create_engine, select
from sqlmodel.pool import StaticPool

from resthub.core.db import get_session
from resthub.main import app
from resthub.models.menu import (
    Category,
    Product,
    ProductVariant,
    ensure_exclusive_price,
    ensure_price_precision,
    slugify,
    unique_slug,
)


@pytest.fixture()
def session() -> Generator[Session]:
    """Yield a Session bound to fresh in-memory SQLite with catalog tables."""
    engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    SQLModel.metadata.create_all(engine)
    try:
        with Session(engine) as db:
            yield db
    finally:
        # Release the pooled SQLite connection so no connection is left unclosed.
        engine.dispose()


@pytest.fixture()
def client(session: Session) -> Generator[TestClient]:
    """Yield a TestClient with ``get_session`` overridden to the test session."""

    def override_get_session() -> Generator[Session]:
        yield session

    app.dependency_overrides[get_session] = override_get_session
    try:
        with TestClient(app) as test_client:
            yield test_client
    finally:
        app.dependency_overrides.pop(get_session, None)


def add_category(db: Session, *, name: str, sort_order: int = 0) -> Category:
    """Create a category with a unique slug derived from its name."""
    taken = {c.slug for c in db.exec(select(Category)).all()}
    category = Category(name=name, slug=unique_slug(slugify(name), taken), sort_order=sort_order)
    db.add(category)
    db.commit()
    db.refresh(category)
    return category


def add_product(
    db: Session,
    *,
    category: Category,
    name: str,
    price: Decimal | None = None,
    sort_order: int = 0,
    is_available: bool = True,
    description: str | None = None,
) -> Product:
    """Create an own-price or varianted product (price None) under a category."""
    ensure_exclusive_price(price, 0)
    ensure_price_precision(price)
    product = Product(
        category_id=category.id,
        name=name,
        description=description,
        price=price,
        sort_order=sort_order,
        is_available=is_available,
    )
    db.add(product)
    db.commit()
    db.refresh(product)
    return product


def add_variant(
    db: Session,
    *,
    product: Product,
    name: str,
    price: Decimal,
    sort_order: int = 0,
    is_available: bool = True,
) -> ProductVariant:
    """Create a variant under a product, enforcing the exclusive-price rule."""
    ensure_exclusive_price(product.price, 1)
    ensure_price_precision(price)
    variant = ProductVariant(
        product_id=product.id,
        name=name,
        price=price,
        sort_order=sort_order,
        is_available=is_available,
    )
    db.add(variant)
    db.commit()
    db.refresh(variant)
    return variant
