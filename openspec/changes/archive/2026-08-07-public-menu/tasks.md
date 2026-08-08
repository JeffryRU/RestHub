# Tasks: Public Menu (public-menu)

## Review Workload Forecast

| Field | Value |
|-------|-------|
| Estimated changed lines | PR 1 ≈430, PR 2 ≈260 (total ≈690) |
| 400-line budget risk | High (combined), Low–Medium per slice |
| Chained PRs recommended | Yes |
| Suggested split | PR 1 → PR 2 (stacked-to-main) |
| Delivery strategy | auto-chain |
| Chain strategy | stacked-to-main |

Decision needed before apply: No
Chained PRs recommended: Yes
Chain strategy: stacked-to-main
400-line budget risk: High

### Suggested Work Units

| Unit | Goal | Likely PR | Focused test command | Runtime harness | Rollback boundary |
|------|------|-----------|----------------------|-----------------|-------------------|
| 1 | Functional public menu (models, schemas, router, main, conftest, tests, seed) | PR 1 | `uv run pytest` (cwd `apps/api`) | `uv run uvicorn resthub.main:app --reload` then `GET /public/menu` | Revert PR 1; schema-free, `create_all` only, no data loss |
| 2 | Alembic bootstrap + initial migration + cycle test | PR 2 | `uv run pytest tests/test_alembic_cycle.py` (cwd `apps/api`) | `docker compose up -d db` then `uv run alembic upgrade head && alembic downgrade base` | Revert PR 2; no schema yet in main, downgrade drops clean |

## Phase 1: Test Harness (PR 1)

- [x] 1.1 Create `tests/conftest.py`: in-memory SQLite engine + `SQLModel.metadata.create_all`, `app.dependency_overrides[get_session]` (core/db.py untouched), TestClient fixture, catalog builders honoring exclusive-price + slug rules.
- [x] 1.2 RED: `tests/test_menu_models.py` — `ensure_exclusive_price(30, 1)` raises `ValueError`; `slugify("Entradas")=="entradas"`; duplicate names get distinct slugs; varianted product `price is None`.
- [x] 1.3 GREEN: create `src/resthub/models/menu.py` — Category, Product, ProductVariant (SQLModel, FK+index, `price Decimal\|None`, unique slug index), helpers `slugify`/`unique_slug`/`ensure_exclusive_price`.

## Phase 2: Endpoint (PR 1)

- [x] 2.1 RED: `tests/test_public_menu.py` — scenarios: nested 200 no-auth; empty catalog → `categories: []`; varianted `price: null` present (not omitted); own-price numeric; agotado product+variant included flagged false; empty category omitted; only-agotado category present; `sort_order` ordering per level.
- [x] 2.2 GREEN: create `src/resthub/schemas/menu.py` — MenuOut/CategoryOut/ProductOut/ProductVariantOut; `price: Decimal\|None` always present, no `exclude_none`.
- [x] 2.3 GREEN: create `src/resthub/api/routes/menu.py` — `GET /public/menu` (prefix `/public`, tag `public`), two grouped queries (outerjoin Category⟕Product; ProductVariant), no `is_available` filter, drop empty categories.
- [x] 2.4 GREEN: modify `src/resthub/main.py` — import + `include_router(menu_router)` in `create_app()`.

## Phase 3: Seed + Verification (PR 1)

- [x] 3.1 RED: seed invariant test — seeded catalog contains own-price S/30 and varianted (S/40/S/60) rows, all slugs unique, exclusive rule holds.
- [x] 3.2 GREEN: create `scripts/seed.py` — curated dev seed (own-price + varianted + optional agotado demo row), dev script not migration.
- [x] 3.3 Verify: `uv run pytest` + `uv run ruff check` from `apps/api` green; manual `GET /public/menu`.

## Phase 4: Alembic Bootstrap (PR 2)

- [x] 4.1 Create `alembic.ini`, `alembic/env.py` (wired to `Settings.database_url`), `alembic/script.py.mako`.
- [x] 4.2 RED: `tests/test_alembic_cycle.py` — `upgrade head` then `downgrade base` on temp sqlite returns without error.
- [x] 4.3 GREEN: create `alembic/versions/<rev>_create_catalog_tables.py` — creates category/product/product_variant (product.price nullable, variant.price non-null, variant has no desc/image).
- [x] 4.4 Verify: `uv run pytest` + real CLI `alembic upgrade head`/`downgrade base`; schema-only, no seed data.
