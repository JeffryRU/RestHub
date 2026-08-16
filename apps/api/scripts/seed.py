"""Curated development seed for the menu catalog.

Run from ``apps/api``: ``uv run python -m scripts.seed``.

This is a developer convenience script, NOT a migration: it never modifies the
schema, and ``alembic downgrade base`` stays clean. Re-running it respects the
exclusive-price and slug-uniqueness invariants.
"""

from decimal import Decimal

from sqlmodel import Session

from resthub.core.db import engine
from resthub.models.menu import (
    Category,
    Product,
    ProductVariant,
    ensure_exclusive_price,
    ensure_price_precision,
    slugify,
    unique_slug,
)

CECINAS_OWN_PRICE = Decimal("30.00")
FUENTE_VARIANT_PRICES = (Decimal("40.00"), Decimal("60.00"))
CHICHA_PRICE = Decimal("8.00")


def seed(session: Session) -> None:
    """Insert the curated menu, covering both own-price and varianted products."""
    taken_slugs: set[str] = set()

    cecinas = Category(name="Cecinas", slug=unique_slug(slugify("Cecinas"), taken_slugs), sort_order=1)
    taken_slugs.add(cecinas.slug)
    session.add(cecinas)

    bebidas = Category(name="Bebidas", slug=unique_slug(slugify("Bebidas"), taken_slugs), sort_order=2)
    taken_slugs.add(bebidas.slug)
    session.add(bebidas)

    session.flush()

    ensure_exclusive_price(CECINAS_OWN_PRICE, 0)
    ensure_price_precision(CECINAS_OWN_PRICE)
    plato = Product(
        category_id=cecinas.id,
        name="Plato de cecinas",
        description="Cecinas caseras con papas sancochadas.",
        price=CECINAS_OWN_PRICE,
        is_available=True,
        sort_order=1,
    )
    session.add(plato)

    ensure_exclusive_price(None, len(FUENTE_VARIANT_PRICES))
    fuente = Product(
        category_id=cecinas.id,
        name="Fuente de cecinas",
        description="Fuente familiar para compartir.",
        price=None,
        is_available=True,
        sort_order=2,
    )
    session.add(fuente)
    session.flush()

    for index, price in enumerate(FUENTE_VARIANT_PRICES, start=1):
        ensure_price_precision(price)
        session.add(
            ProductVariant(
                product_id=fuente.id,
                name=f"Porción {index}",
                price=price,
                is_available=True,
                sort_order=index,
            )
        )

    # Agotado demo row: pins the "included, flagged false" spec scenario.
    ensure_price_precision(CHICHA_PRICE)
    session.add(
        Product(
            category_id=bebidas.id,
            name="Chicha morada",
            description="Refresco clásico de maíz morado.",
            price=CHICHA_PRICE,
            is_available=False,
            sort_order=1,
        )
    )

    session.commit()


def main() -> None:
    """Run the seed against the configured database."""
    with Session(engine) as session:
        seed(session)


if __name__ == "__main__":
    main()
