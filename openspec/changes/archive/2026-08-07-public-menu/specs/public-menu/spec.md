# Public Menu Specification

## Purpose

Defines the read-only `GET /public/menu` endpoint that returns the catalog as one nested
tree (categories → products → variants) in a single round trip, including agotado items
and omitting empty categories.

## Requirements

### Requirement: Public read-only menu endpoint

The system MUST expose `GET /public/menu` that returns the full menu as a nested tree:
ordered categories → products → variants. It MUST be read-only, unauthenticated, and
tagged `public`. The response MUST be a single round trip (no per-row requests).

#### Scenario: Full nested menu returned

- GIVEN a seeded catalog with categories, products, and variants
- WHEN a client sends `GET /public/menu` without credentials
- THEN the response is `200` with categories containing their products and variants
- AND no authentication is required

#### Scenario: Empty catalog

- GIVEN a database with no menu data
- WHEN a client sends `GET /public/menu`
- THEN the response is `200` with an empty categories array

### Requirement: Response contract with `price: null`

The response MUST expose `price` on every product. A varianted product MUST expose
`price: null` (field present, NOT omitted); an own-price product MUST expose its
numeric price. The response MUST use Pydantic schemas so ORM internals are not leaked.

#### Scenario: Varianted product exposes null price

- GIVEN a varianted product (e.g. "Fuente de cecinas")
- WHEN `GET /public/menu` is called
- THEN that product's JSON contains a `price` field with value `null`

#### Scenario: Own-price product exposes numeric price

- GIVEN an own-price product (e.g. "Plato de cecinas" S/30)
- WHEN `GET /public/menu` is called
- THEN that product's JSON contains `price: 30.00` (present, numeric)

### Requirement: Agotado items included, not hidden

The endpoint MUST INCLUDE products and variants with `is_available=false`, each flagged
`is_available:false`. Non-available items MUST NOT be filtered out of the response.

#### Scenario: Non-available product returned

- GIVEN a product with `is_available=false`
- WHEN `GET /public/menu` is called
- THEN the product appears in the response flagged `is_available:false`

#### Scenario: Non-available variant returned

- GIVEN a variant with `is_available=false` under an available product
- WHEN `GET /public/menu` is called
- THEN the variant appears under its product flagged `is_available:false`

### Requirement: Empty categories omitted

A category with no products at all MUST be omitted from the response. A category that
only contains agotado products is NOT empty and MUST still be present.

#### Scenario: Category with no products absent

- GIVEN a category with zero products
- WHEN `GET /public/menu` is called
- THEN that category is absent from the response

#### Scenario: Category with only agotado products present

- GIVEN a category whose only products are `is_available=false`
- WHEN `GET /public/menu` is called
- THEN the category is present (products are included, so it is not empty)

### Requirement: Ordering by sort_order

Categories, products, and variants MUST each be ordered by `sort_order` ascending within
their level.

#### Scenario: Items ordered by sort_order

- GIVEN siblings with `sort_order` 2 and 1 at any level
- WHEN `GET /public/menu` is called
- THEN the `sort_order` 1 sibling appears before the `sort_order` 2 sibling
