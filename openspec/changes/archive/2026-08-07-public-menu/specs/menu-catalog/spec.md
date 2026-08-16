# Menu Catalog Specification

## Purpose

Defines the SQLModel catalog (Category, Product, ProductVariant), the exclusive price
rule, slug uniqueness, availability flags, the curated dev seed, and Alembic schema
management that the public menu endpoint reads from.

## Requirements

### Requirement: Catalog data model

The system MUST model the catalog as SQLModel tables:
- `Category`: id, name, slug, sort_order.
- `Product`: id, FK category_id, name, description, price (nullable PEN `decimal(10,2)`),
  is_available, image_url (nullable, product-level only), sort_order.
- `ProductVariant`: id, FK product_id, name, price (PEN `decimal(10,2)`), sort_order,
  is_available. MUST NOT have description or image.

#### Scenario: Tables and columns exist

- GIVEN a migrated database
- WHEN the catalog tables are inspected
- THEN `category`, `product`, and `product_variant` tables exist with the specified columns
- AND `product.price` is nullable while `product_variant.price` is non-nullable

#### Scenario: Variant has no description or image

- GIVEN the `product_variant` table
- WHEN its columns are listed
- THEN no `description` or `image` column exists

### Requirement: Exclusive price rule

A product MUST have either its own price (no variants) or variants — never both. A
product with variants MUST have `price = NULL`. The system MUST enforce this invariant.

#### Scenario: Own-price product has no variants

- GIVEN a product with a non-null price (e.g. "Plato de cecinas" S/30)
- WHEN variants are added to it
- THEN the invariant is violated and MUST be rejected by validation

#### Scenario: Varianted product has null price

- GIVEN a product with variants (e.g. "Fuente de cecinas")
- WHEN its price is read
- THEN `price` is `NULL`

### Requirement: Slug generation and uniqueness

The system MUST auto-generate a `Category` slug from its name and MUST guarantee slug
uniqueness across categories.

#### Scenario: Slug derived from name

- GIVEN a category named "Entradas"
- WHEN the category is created
- THEN its slug is derived from the name (e.g. "entradas")

#### Scenario: Duplicate names still unique

- GIVEN two categories intended to share a name
- WHEN both are created
- THEN their slugs MUST differ (uniqueness enforced)

### Requirement: Availability flag

`Product` and `ProductVariant` MUST carry an `is_available` boolean. Agotado state
(`is_available=false`) MUST be persisted, never deleted or hidden at the model layer.

#### Scenario: Agotado value preserved

- GIVEN a product with `is_available=false`
- WHEN it is read back from the store
- THEN the value `false` is returned unchanged

### Requirement: Seed data

The system MUST seed a small curated menu covering BOTH price rules via dev
migration/script: an own-price product (e.g. "Plato de cecinas" S/30) and a varianted
product (e.g. "Fuente de cecinas" S/60 with e.g. S/40/S/60 variants). All seed rows MUST
satisfy the exclusive price rule, and all seed slugs MUST be unique.

#### Scenario: Both price rules seeded

- GIVEN a freshly seeded database
- WHEN the catalog is enumerated
- THEN both an own-price product and a varianted product exist
- AND every row satisfies the exclusive price rule with unique slugs

### Requirement: Schema migration via Alembic

Alembic MUST be bootstrapped with `env.py` wired to `Settings.database_url`. An initial
migration MUST create the catalog tables; `alembic upgrade head` and
`alembic downgrade base` MUST complete cleanly.

#### Scenario: Upgrade and downgrade cycle

- GIVEN a `<database_url>` in Settings
- WHEN `alembic upgrade head` then `alembic downgrade base` run
- THEN tables are created and then dropped without error

### Requirement: Test isolation

Tests MUST use in-memory SQLite with `create_all` and a session dependency override.
The suite MUST run with strict TDD via `uv run pytest` from `apps/api`, with no external
database dependency.

#### Scenario: Test suite runs isolated

- GIVEN the test suite configured for in-memory SQLite
- WHEN `uv run pytest` executes from `apps/api`
- THEN tests pass against the overridden session without touching external databases
