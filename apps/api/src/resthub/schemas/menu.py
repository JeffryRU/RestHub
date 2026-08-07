"""Pydantic response schemas for the public menu tree."""

from decimal import Decimal

from pydantic import BaseModel, field_serializer


class ProductVariantOut(BaseModel):
    """A variant of a varianted product."""

    id: int
    name: str
    price: Decimal
    sort_order: int
    is_available: bool

    @field_serializer("price")
    def _serialize_price(self, value: Decimal) -> float:
        return float(value)


class ProductOut(BaseModel):
    """A product with its variants; price is null when varianted."""

    id: int
    name: str
    description: str | None
    price: Decimal | None
    is_available: bool
    image_url: str | None
    sort_order: int
    variants: list[ProductVariantOut]

    @field_serializer("price")
    def _serialize_price(self, value: Decimal | None) -> float | None:
        return float(value) if value is not None else None


class CategoryOut(BaseModel):
    """A category with its ordered products."""

    id: int
    name: str
    slug: str
    sort_order: int
    products: list[ProductOut]


class MenuOut(BaseModel):
    """Top-level public menu payload."""

    categories: list[CategoryOut]
