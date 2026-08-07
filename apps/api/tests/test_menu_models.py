"""Model-layer invariants: exclusive price rule, slug generation, availability."""

from decimal import Decimal

import pytest

from resthub.models.menu import ensure_exclusive_price, slugify
from tests.conftest import add_category, add_product, add_variant


class TestExclusivePriceRule:
    def test_raises_when_own_price_and_variants_both(self) -> None:
        with pytest.raises(ValueError):
            ensure_exclusive_price(Decimal("30"), 1)

    def test_allows_own_price_without_variants(self) -> None:
        ensure_exclusive_price(Decimal("30"), 0)

    def test_allows_variants_without_own_price(self) -> None:
        ensure_exclusive_price(None, 2)

    def test_varianted_product_has_none_price(self, session) -> None:
        category = add_category(session, name="Cecinas")
        product = add_product(session, category=category, name="Fuente de cecinas", price=None)
        add_variant(session, product=product, name="Mediana", price=Decimal("40.00"))
        session.refresh(product)
        assert product.price is None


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


class TestAvailabilityFlag:
    def test_agotado_value_preserved_unchanged(self, session) -> None:
        category = add_category(session, name="Bebidas")
        product = add_product(
            session, category=category, name="Chicha morada", price=Decimal("8.00"), is_available=False
        )
        session.refresh(product)
        assert product.is_available is False
