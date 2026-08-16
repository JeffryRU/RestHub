"""Menu catalog SQLModel tables plus slug and exclusive-price invariants."""

import re
from decimal import Decimal

from sqlalchemy import Column, Numeric
from sqlmodel import Field, SQLModel


def slugify(name: str) -> str:
    """Lowercase a name and collapse non-alphanumerics into single hyphens."""
    slug = re.sub(r"[^a-z0-9]+", "-", name.lower()).strip("-")
    return slug


def unique_slug(base: str, taken: set[str]) -> str:
    """Return ``base`` or ``base-N`` when the base slug is already taken."""
    if base not in taken:
        return base
    counter = 2
    while f"{base}-{counter}" in taken:
        counter += 1
    return f"{base}-{counter}"


def ensure_exclusive_price(price: Decimal | None, n_variants: int) -> None:
    """Raise ``ValueError`` when a product has both an own price and variants."""
    if price is not None and n_variants > 0:
        raise ValueError("own price XOR variants, never both")


# Mirrors the numeric(10, 2) price columns: 10 total digits, 2 of them decimal.
PRICE_MAX_DECIMAL_PLACES = 2
PRICE_UPPER_BOUND = Decimal("100000000")  # 10 - 2 = 8 integer digits


def ensure_price_precision(price: Decimal | None) -> None:
    """Raise ``ValueError`` when a price does not fit the numeric(10, 2) columns.

    PostgreSQL rejects these values on its own, but the sqlite test engine ignores
    precision and scale, so the invariant is enforced here to stay provable.
    """
    if price is None:
        return
    if not price.is_finite():
        raise ValueError("price must be a finite decimal")
    if -price.as_tuple().exponent > PRICE_MAX_DECIMAL_PLACES:
        raise ValueError("price allows at most 2 decimal places")
    if price.copy_abs() >= PRICE_UPPER_BOUND:
        raise ValueError("price allows at most 8 integer digits")


class Category(SQLModel, table=True):
    """A menu category grouping products."""

    __tablename__ = "category"

    id: int | None = Field(default=None, primary_key=True)
    name: str
    slug: str = Field(unique=True, index=True)
    sort_order: int = 0


class Product(SQLModel, table=True):
    """A menu product: either own-priced or backed by variants, never both."""

    __tablename__ = "product"

    id: int | None = Field(default=None, primary_key=True)
    category_id: int = Field(foreign_key="category.id", index=True)
    name: str
    description: str | None = None
    price: Decimal | None = Field(default=None, sa_column=Column(Numeric(10, 2), nullable=True))
    is_available: bool = True
    image_url: str | None = None
    sort_order: int = 0


class ProductVariant(SQLModel, table=True):
    """A sizing/variant of a varianted product (price is never null)."""

    __tablename__ = "product_variant"

    id: int | None = Field(default=None, primary_key=True)
    product_id: int = Field(foreign_key="product.id", index=True)
    name: str
    price: Decimal = Field(sa_column=Column(Numeric(10, 2), nullable=False))
    is_available: bool = True
    sort_order: int = 0
