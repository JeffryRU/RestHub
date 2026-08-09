"""Model-layer invariants: exclusive price rule, slug generation, availability, seed."""

from decimal import Decimal

import pytest
from sqlmodel import select

from resthub.models.menu import (
    Category,
    Product,
    ProductVariant,
    ensure_exclusive_price,
    ensure_price_precision,
    slugify,
    unique_slug,
)
from tests.conftest import add_category, add_product, add_variant


class TestExclusivePriceRule:
    def test_raises_when_own_price_and_variants_both(self) -> None:
        with pytest.raises(ValueError):
            ensure_exclusive_price(Decimal("30"), 1)

    def test_allows_own_price_without_variants(self) -> None:
        assert ensure_exclusive_price(Decimal("30"), 0) is None

    def test_allows_variants_without_own_price(self) -> None:
        assert ensure_exclusive_price(None, 2) is None

    def test_varianted_product_has_none_price(self, session) -> None:
        category = add_category(session, name="Cecinas")
        product = add_product(session, category=category, name="Fuente de cecinas", price=None)
        add_variant(session, product=product, name="Mediana", price=Decimal("40.00"))
        session.refresh(product)
        assert product.price is None


class TestPricePrecision:
    """The numeric(10, 2) column is enforced by PostgreSQL only; sqlite ignores it."""

    def test_rejects_third_decimal(self) -> None:
        with pytest.raises(ValueError):
            ensure_price_precision(Decimal("30.005"))

    def test_rejects_ninth_integer_digit(self) -> None:
        with pytest.raises(ValueError):
            ensure_price_precision(Decimal("100000000"))

    def test_rejects_non_finite(self) -> None:
        with pytest.raises(ValueError):
            ensure_price_precision(Decimal("NaN"))

    def test_allows_two_decimals(self) -> None:
        assert ensure_price_precision(Decimal("30.00")) is None

    def test_allows_largest_representable_price(self) -> None:
        assert ensure_price_precision(Decimal("99999999.99")) is None

    def test_allows_absent_price(self) -> None:
        assert ensure_price_precision(None) is None


class TestSlugify:
    def test_derived_from_name(self) -> None:
        assert slugify("Entradas") == "entradas"

    def test_collapses_runs_of_non_alphanumerics(self) -> None:
        assert slugify("Plato & Salsa!") == "plato-salsa"

    def test_lowercases_input(self) -> None:
        assert slugify("Antojos Peruanos") == "antojos-peruanos"


class TestSlugUniqueness:
    def test_duplicate_names_get_distinct_slugs(self, session) -> None:
        first = add_category(session, name="Entradas")
        second = add_category(session, name="Entradas")
        assert first.slug == "entradas"
        assert second.slug == "entradas-2"
        assert first.slug != second.slug

    def test_escalates_past_second_collision(self) -> None:
        assert unique_slug("parrilla", {"parrilla", "parrilla-2"}) == "parrilla-3"


class TestAvailabilityFlag:
    def test_agotado_value_preserved_unchanged(self, session) -> None:
        category = add_category(session, name="Bebidas")
        product = add_product(
            session, category=category, name="Chicha morada", price=Decimal("8.00"), is_available=False
        )
        session.refresh(product)
        assert product.is_available is False


class TestSeedInvariants:
    def test_seeded_catalog_has_both_price_rules(self, session) -> None:
        from scripts.seed import seed

        seed(session)

        products = session.exec(select(Product)).all()
        variants = session.exec(select(ProductVariant)).all()

        by_name = {p.name: p for p in products}
        assert "Plato de cecinas" in by_name
        assert by_name["Plato de cecinas"].price == Decimal("30.00")
        assert "Fuente de cecinas" in by_name
        assert by_name["Fuente de cecinas"].price is None

        fuente_variants = [v for v in variants if v.product_id == by_name["Fuente de cecinas"].id]
        assert sorted([v.price for v in fuente_variants]) == [Decimal("40.00"), Decimal("60.00")]

    def test_seeded_slugs_unique_and_exclusive_rule_holds(self, session) -> None:
        from scripts.seed import seed

        seed(session)

        categories = session.exec(select(Category)).all()
        slugs = [c.slug for c in categories]
        assert len(slugs) == len(set(slugs))

        products = session.exec(select(Product)).all()
        variants = session.exec(select(ProductVariant)).all()
        varianted_ids = {v.product_id for v in variants}
        for product in products:
            ensure_exclusive_price(product.price, 1 if product.id in varianted_ids else 0)
