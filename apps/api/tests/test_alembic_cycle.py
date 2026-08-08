"""Alembic bootstrap tests: upgrade head then downgrade base on a temp SQLite DB."""

from pathlib import Path

from alembic import command
from alembic.config import Config
from sqlalchemy import Engine, create_engine, inspect
from sqlalchemy.engine import Inspector

from resthub.core.config import get_settings

API_ROOT = Path(__file__).resolve().parent.parent


def _alembic_config() -> Config:
    """Return an Alembic Config rooted at the API's ``alembic.ini``."""
    return Config(str(API_ROOT / "alembic.ini"))


def _point_settings_at(url: str, monkeypatch) -> None:
    """Point ``Settings.database_url`` at ``url`` for the duration of a test."""
    monkeypatch.setenv("DATABASE_URL", url)
    get_settings.cache_clear()


def _reset_settings_cache() -> None:
    """Drop the cached Settings entry so later tests re-build from the env."""
    get_settings.cache_clear()


def _inspect(url: str) -> tuple[Engine, Inspector]:
    """Return a disposable engine + inspector for ``url`` (caller disposes engine)."""
    engine = create_engine(url)
    return engine, inspect(engine)


def test_upgrade_head_creates_catalog_tables(tmp_path, monkeypatch) -> None:
    """alembic upgrade head on a fresh DB creates the three catalog tables."""
    url = f"sqlite:///{tmp_path / 'upgrade.db'}"
    _point_settings_at(url, monkeypatch)
    try:
        command.upgrade(_alembic_config(), "head")
    finally:
        _reset_settings_cache()

    engine, inspector = _inspect(url)
    try:
        assert {"category", "product", "product_variant"} <= set(inspector.get_table_names())
    finally:
        engine.dispose()


def test_upgrade_then_downgrade_cycle_drops_tables(tmp_path, monkeypatch) -> None:
    """alembic upgrade head then downgrade base creates then drops the tables."""
    url = f"sqlite:///{tmp_path / 'cycle.db'}"
    _point_settings_at(url, monkeypatch)
    try:
        command.upgrade(_alembic_config(), "head")
        # Prove the upgrade really created the tables before the downgrade runs.
        engine, inspector = _inspect(url)
        try:
            assert {"category", "product", "product_variant"} <= set(inspector.get_table_names())
        finally:
            engine.dispose()

        command.downgrade(_alembic_config(), "base")
    finally:
        _reset_settings_cache()

    engine, inspector = _inspect(url)
    try:
        tables = set(inspector.get_table_names())
        assert "category" not in tables
        assert "product" not in tables
        assert "product_variant" not in tables
    finally:
        engine.dispose()


def test_migrated_schema_matches_catalog_contract(tmp_path, monkeypatch) -> None:
    """Migrated tables honor nullability, FK/indexes, and no desc/image on variant."""
    url = f"sqlite:///{tmp_path / 'contract.db'}"
    _point_settings_at(url, monkeypatch)
    try:
        command.upgrade(_alembic_config(), "head")
    finally:
        _reset_settings_cache()

    engine, inspector = _inspect(url)
    try:
        product_columns = {c["name"]: c for c in inspector.get_columns("product")}
        variant_columns = {c["name"]: c for c in inspector.get_columns("product_variant")}

        # product.price is nullable; product_variant.price is NOT NULL.
        assert product_columns["price"]["nullable"] is True
        assert variant_columns["price"]["nullable"] is False

        # product_variant MUST NOT carry description or image.
        assert "description" not in variant_columns
        assert "image" not in variant_columns

        # Unique slug index on category, FK indexes on the child tables.
        category_indexes = {idx["name"] for idx in inspector.get_indexes("category")}
        product_indexes = {idx["name"] for idx in inspector.get_indexes("product")}
        variant_indexes = {idx["name"] for idx in inspector.get_indexes("product_variant")}
        assert "ix_category_slug" in category_indexes
        assert "ix_product_category_id" in product_indexes
        assert "ix_product_variant_product_id" in variant_indexes

        # Foreign keys point at the right parents.
        product_fks = {fk["referred_table"] for fk in inspector.get_foreign_keys("product")}
        variant_fks = {fk["referred_table"] for fk in inspector.get_foreign_keys("product_variant")}
        assert product_fks == {"category"}
        assert variant_fks == {"product"}
    finally:
        engine.dispose()
