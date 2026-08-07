"""Public menu endpoint scenarios: nesting, price contract, agotado, ordering."""

from decimal import Decimal

from tests.conftest import add_category, add_product, add_variant


class TestNestedTree:
    def test_full_menu_returns_200_without_auth(self, client, session) -> None:
        category = add_category(session, name="Cecinas", sort_order=1)
        add_product(session, category=category, name="Plato de cecinas", price=Decimal("30.00"), sort_order=1)
        varianted = add_product(session, category=category, name="Fuente de cecinas", price=None, sort_order=2)
        add_variant(session, product=varianted, name="Mediana", price=Decimal("40.00"), sort_order=1)
        add_variant(session, product=varianted, name="Grande", price=Decimal("60.00"), sort_order=2)

        response = client.get("/public/menu")

        assert response.status_code == 200
        body = response.json()
        assert body["categories"][0]["name"] == "Cecinas"
        assert body["categories"][0]["slug"] == "cecinas"
        assert len(body["categories"][0]["products"]) == 2

    def test_empty_catalog_returns_empty_categories(self, client) -> None:
        response = client.get("/public/menu")

        assert response.status_code == 200
        assert response.json() == {"categories": []}


class TestPriceContract:
    def test_varianted_product_exposes_price_null_present(self, client, session) -> None:
        category = add_category(session, name="Cecinas")
        varianted = add_product(session, category=category, name="Fuente de cecinas", price=None)
        add_variant(session, product=varianted, name="Mediana", price=Decimal("40.00"))

        product = client.get("/public/menu").json()["categories"][0]["products"][0]

        assert "price" in product
        assert product["price"] is None

    def test_own_price_product_exposes_numeric_price(self, client, session) -> None:
        category = add_category(session, name="Cecinas")
        add_product(session, category=category, name="Plato de cecinas", price=Decimal("30.00"))

        product = client.get("/public/menu").json()["categories"][0]["products"][0]

        assert product["price"] == 30.0


class TestAgotadoIncluded:
    def test_unavailable_product_returned_flagged_false(self, client, session) -> None:
        category = add_category(session, name="Bebidas")
        add_product(session, category=category, name="Chicha morada", price=Decimal("8.00"), is_available=False)

        product = client.get("/public/menu").json()["categories"][0]["products"][0]

        assert product["name"] == "Chicha morada"
        assert product["is_available"] is False

    def test_unavailable_variant_returned_flagged_false(self, client, session) -> None:
        category = add_category(session, name="Cecinas")
        varianted = add_product(session, category=category, name="Fuente de cecinas", price=None)
        add_variant(session, product=varianted, name="Mediana", price=Decimal("40.00"), is_available=False)

        variant = client.get("/public/menu").json()["categories"][0]["products"][0]["variants"][0]

        assert variant["name"] == "Mediana"
        assert variant["is_available"] is False


class TestEmptyCategoryOmission:
    def test_category_with_no_products_is_omitted(self, client, session) -> None:
        add_category(session, name="Vacía", sort_order=1)
        category = add_category(session, name="Con platos", sort_order=2)
        add_product(session, category=category, name="Ceviche", price=Decimal("25.00"))

        body = client.get("/public/menu").json()

        assert [c["name"] for c in body["categories"]] == ["Con platos"]

    def test_category_with_only_agotado_products_is_present(self, client, session) -> None:
        category = add_category(session, name="Bebidas")
        add_product(session, category=category, name="Agua", price=Decimal("3.00"), is_available=False)

        body = client.get("/public/menu").json()

        assert [c["name"] for c in body["categories"]] == ["Bebidas"]


class TestOrdering:
    def test_categories_ordered_by_sort_order(self, client, session) -> None:
        second = add_category(session, name="Segundo", sort_order=2)
        first = add_category(session, name="Primero", sort_order=1)
        add_product(session, category=first, name="A", price=Decimal("1.00"))
        add_product(session, category=second, name="B", price=Decimal("1.00"))

        names = [c["name"] for c in client.get("/public/menu").json()["categories"]]

        assert names == ["Primero", "Segundo"]

    def test_products_and_variants_ordered_by_sort_order(self, client, session) -> None:
        category = add_category(session, name="Entradas")
        add_product(session, category=category, name="Primer plato", price=Decimal("10.00"), sort_order=1)
        varianted = add_product(session, category=category, name="Segundo plato", price=None, sort_order=2)
        add_variant(session, product=varianted, name="Grande", price=Decimal("20.00"), sort_order=2)
        add_variant(session, product=varianted, name="Mediana", price=Decimal("15.00"), sort_order=1)

        category_out = client.get("/public/menu").json()["categories"][0]

        assert [p["name"] for p in category_out["products"]] == ["Primer plato", "Segundo plato"]
        assert [v["name"] for v in category_out["products"][1]["variants"]] == ["Mediana", "Grande"]
