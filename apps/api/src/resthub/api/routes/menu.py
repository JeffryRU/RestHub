"""Public read-only menu endpoint."""

from typing import Annotated

from fastapi import APIRouter, Depends
from sqlmodel import Session, select

from resthub.core.db import get_session
from resthub.models.menu import Category, Product, ProductVariant
from resthub.schemas.menu import CategoryOut, MenuOut, ProductOut, ProductVariantOut

router = APIRouter(prefix="/public", tags=["public"])


@router.get("/menu", response_model=MenuOut)
def get_public_menu(
    *,
    session: Annotated[Session, Depends(get_session)],
) -> MenuOut:
    """Return the full menu as a nested categories -> products -> variants tree."""
    # Two grouped queries (N+1-free): Query A joins categories with their
    # products, Query B loads all variants. Grouping happens in Python; SQL
    # ordering plus dict insertion order yields the correct sort_order per
    # level with no re-sort.
    category_rows = session.exec(
        select(Category, Product)
        .outerjoin(Product, Product.category_id == Category.id)
        .order_by(Category.sort_order, Category.id, Product.sort_order, Product.id)
    ).all()
    variant_rows = session.exec(
        select(ProductVariant).order_by(ProductVariant.product_id, ProductVariant.sort_order, ProductVariant.id)
    ).all()

    variants_by_product: dict[int, list[ProductVariantOut]] = {}
    for variant in variant_rows:
        variants_by_product.setdefault(variant.product_id, []).append(
            ProductVariantOut(
                id=variant.id,
                name=variant.name,
                price=variant.price,
                sort_order=variant.sort_order,
                is_available=variant.is_available,
            )
        )

    # Group products by category; drop categories that have no products at all
    # (the outerjoin row where Product is None). Agotado items are always kept.
    products_by_category: dict[int, list[ProductOut]] = {}
    for _category, product in category_rows:
        if product is None:
            continue
        products_by_category.setdefault(product.category_id, []).append(
            ProductOut(
                id=product.id,
                name=product.name,
                description=product.description,
                price=product.price,
                is_available=product.is_available,
                image_url=product.image_url,
                sort_order=product.sort_order,
                variants=variants_by_product.get(product.id, []),
            )
        )

    categories: list[CategoryOut] = []
    seen_category_ids: set[int] = set()
    for category, _ in category_rows:
        if category.id in seen_category_ids:
            continue
        seen_category_ids.add(category.id)
        if category.id not in products_by_category:
            continue
        categories.append(
            CategoryOut(
                id=category.id,
                name=category.name,
                slug=category.slug,
                sort_order=category.sort_order,
                products=products_by_category[category.id],
            )
        )

    return MenuOut(categories=categories)
