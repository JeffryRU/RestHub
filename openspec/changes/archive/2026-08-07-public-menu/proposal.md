# Proposal: Public Menu (public-menu)

## Intent
RestHub has no customer-facing menu. Slice 1 delivers a read-only `GET /public/menu`
(one round trip: categories → products → variants) from a SQLModel catalog with local
seed, establishing model + price/availability invariants admin CRUD builds on later.

## Scope

### In Scope
- Models: `Category`; `Product` (single-language name/description, nullable product-level
  `image_url`); `ProductVariant` (name, price, sort_order, is_available; FK to product;
  no description/image).
- Exclusive price rule: own price (no variants) XOR variants — never both.
- Prices: PEN `decimal(10,2)`. Slugs auto-generated, unique.
- `GET /public/menu` INCLUDES `is_available=false` items (agotado); omits empty categories.
- Seed via dev migration/script; Alembic bootstrap + initial migration.
- Tests: in-memory SQLite + `create_all` + session override; strict TDD.

### Out of Scope
Admin CRUD, auth, image upload, scheduling/hours, i18n, web UI, realtime, orders; any
write endpoint.

## Capabilities
### New Capabilities
- `menu-catalog`: model + exclusive price rule, slug uniqueness, availability, seed, Alembic.
- `public-menu`: read-only `GET /public/menu` nested response, ordering, agotado inclusion.

### Modified Capabilities
None — greenfield (`openspec/specs/` empty).

## Approach
Exploration Approach 1: single read-model endpoint. Two queries (categories+products,
variants) grouped in Python (no N+1); Pydantic response schemas mask ORM internals.
Router-per-resource (`api/routes/menu.py`), tagged `public`, in `create_app()`. Alembic
env.py wired to `Settings.database_url`.

## Affected Areas
| Area | Impact | Description |
|------|--------|-------------|
| `apps/api/alembic/` | New | Bootstrap + migration + seed |
| `apps/api/src/resthub/models/menu.py` | New | Category, Product, ProductVariant |
| `apps/api/src/resthub/schemas/menu.py` | New | Menu/Category/Product/VariantOut |
| `apps/api/src/resthub/api/routes/menu.py` | New | `GET /public/menu` router |
| `apps/api/src/resthub/main.py` | Modified | Register menu router |
| `apps/api/src/resthub/core/db.py` | Modified | Session override for tests |
| `apps/api/tests/` | New | `test_public_menu.py` (TDD) |

## Risks
| Risk | Likelihood | Mitigation |
|------|------------|------------|
| Alembic greenfield bootstrap fails | Med | Standard template; verify downgrade |
| SQLite vs Postgres divergence (decimal) | Low | Keep `decimal(10,2)`; dev on Postgres |
| Exclusive-price invariant broken | Low | Validation + seed test (no both) |
| Agotado rule misread as "hide" | Med | Spec pins `is_available=false` inclusion |

## Rollback Plan
Single PR, greenfield, no consumers. Revert commit; `alembic downgrade base` drops
tables. Seed-only — no data loss.

## Dependencies
Existing SQLModel/Alembic/pydantic in `pyproject.toml`; no new deps. Postgres 17
(docker-compose) for dev; tests use SQLite.

## Success Criteria
- [ ] One-round-trip tree; own-price and variant products render (e.g., "Plato de cecinas"
  S/30 / "Fuente de cecinas" S/60).
- [ ] Non-available items returned `is_available=false`; empty categories absent.
- [ ] Exclusive price rule holds for all seed rows; slugs unique.
- [ ] Alembic upgrade/downgrade clean; `uv run pytest` green from `apps/api`.

## Resolved Decisions
- Varianted products expose `price: null` (field present, not omitted) in the response.
- Seed: small curated menu covering BOTH price rules — an own-price product (e.g. "Plato de
  cecinas" S/30) and a varianted product (e.g. "Fuente de cecinas" S/60).
