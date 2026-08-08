# Design: Public Menu (public-menu)

## Technical Approach
Greenfield read-model slice: 3 SQLModel tables; `GET /public/menu` assembled from **two** queries grouped in Python (N+1-free); Pydantic out-schemas mask ORM internals; exclusive-price and slug invariants enforced at the model/seed layer; Alembic bootstrapped against `Settings.database_url`; in-memory SQLite test isolation. Maps to proposal Approach 1 and delta specs `menu-catalog` + `public-menu`.

## Architecture Decisions

| Decision | Choice | Alternatives / rationale |
|---|---|---|
| Tree assembly | **2 SQL queries, grouped in Python** | One JOIN produces cartesian rows + dedupe cost; N+1 is slow. Query A: `select(Category, Product).outerjoin(Product).order_by(Category.sort_order, Product.sort_order)`; Query B: `select(ProductVariant).order_by(ProductVariant.product_id, ProductVariant.sort_order)`. Group into insertion-ordered dicts keyed by id — SQL order + dict insertion order yields correct `sort_order` per level with no re-sort. Drop categories whose product list is empty (the `Product=None` outerjoin row) → empty-category omission; no `is_available` filter anywhere → agotado included. |
| `price: null` present | **Explicit `price: Decimal\|None` field; never `exclude_none`** | FastAPI/Pydantic v2 serializes a declared nullable field as `"price": null` (not omitted). Own-price renders numeric (`30.0` JSON). |
| Nested response | **Build schema instances explicitly in Python** | Avoids `from_attributes` recursion/ORM leaking; tree shape fully controlled. |
| Exclusive-price rule | **`ensure_exclusive_price(price, variant_count)` helper in models** | No admin write endpoint in slice 1, so DB can't express XOR directly; helper is the single enforcement point called by seed + future CRUD; RED test proves violation raises `ValueError`. |
| Slug generation | **`slugify(name)` + `unique_slug(name, taken)` + `unique=True` index** | Lowercase, non-alnum→`-`, collapse; app dedup appends `-2`, `-3`; DB unique index is backstop. |
| Seed | **Dev script `scripts/seed.py`, not a migration** | Keeps migration schema-only → `downgrade base` clean (no data reversal); tests build their own fixtures, independent of seed. |
| Session override | **Tests only (`conftest.py`); `core/db.py` unchanged** | Deviates from proposal's "db.py Modified" row: test-side `app.dependency_overrides[get_session]` needs zero prod change → smaller diff, no prod risk. |
| Delivery | **2 chained PRs** | Functional slice ≈430 lines + Alembic slice ≈260 (template-heavy) — one PR overruns the 400-line budget. |

## Data Flow

```
GET /public/menu              (no auth, read-only, tag: public)
        │
        ▼  routes/menu.py
 Query A: Category ⟕ Product     order(Category.sort_order, Product.sort_order)
 Query B: ProductVariant         order(product_id, sort_order)
        │
        ▼  group in dicts (id-keyed, insertion-ordered); drop empty categories
 CategoryOut → products → variants   (no is_available filter)
        │
        ▼  schemas/menu.py  (price: Decimal|None — always present)
 JSON { categories: [ {id,name,slug,sort_order, products:[{id,name,description,
       price,is_available,image_url,sort_order, variants:[...]} ]} ] }
```

## File Changes

| File | Action | Description |
|---|---|---|
| `src/resthub/models/menu.py` | Create | Category, Product, ProductVariant + `slugify`/`unique_slug`/`ensure_exclusive_price` |
| `src/resthub/schemas/menu.py` | Create | MenuOut/CategoryOut/ProductOut/ProductVariantOut |
| `src/resthub/api/routes/menu.py` | Create | `GET /public/menu` router (prefix `/public`, tag `public`) |
| `src/resthub/main.py` | Modify | import + include menu router in `create_app()` |
| `scripts/seed.py` | Create | curated dev seed (own-price S/30 + varianted S/40/S/60, unique slugs) |
| `tests/conftest.py` | Create | sqlite engine + `get_session` override + client + builders |
| `tests/test_public_menu.py` | Create | endpoint scenarios (RED-first TDD) |
| `tests/test_menu_models.py` | Create | invariants: exclusive rule, slug, availability, seed |
| `alembic.ini`, `alembic/env.py`, `alembic/script.py.mako`, `alembic/versions/<rev>_create_catalog_tables.py` | Create | Alembic bootstrap → `Settings.database_url` (Scope B) |
| `tests/test_alembic_cycle.py` | Create | upgrade head → downgrade base on temp sqlite (Scope B) |
| `src/resthub/core/db.py` | *(no change)* | documented deviation — override lives in tests |

## Interfaces / Contracts

```python
# models/menu.py — SQLModel(table=True)
class Category:    id; name:str; slug:str = Field(unique=True, index=True); sort_order:int
class Product:     id; category_id = ForeignKey("category.id", index=True); name:str;
                   description:str|None; price:Decimal|None; is_available:bool=True;
                   image_url:str|None; sort_order:int
class ProductVariant: id; product_id = ForeignKey("product.id", index=True); name:str;
                   price:Decimal; is_available:bool=True; sort_order:int   # no desc/image

def ensure_exclusive_price(price: Decimal | None, n_variants: int) -> None:
    if price is not None and n_variants > 0:
        raise ValueError("own price XOR variants, never both")
```
```python
# schemas/menu.py — field PRESENT, never omitted (no exclude_none)
class ProductVariantOut(BaseModel): id:int; name:str; price:Decimal; sort_order:int; is_available:bool
class ProductOut(BaseModel): id:int; name:str; description:str|None; price:Decimal|None;
                             is_available:bool; image_url:str|None; sort_order:int; variants:list[ProductVariantOut]
class CategoryOut(BaseModel): id:int; name:str; slug:str; sort_order:int; products:list[ProductOut]
class MenuOut(BaseModel): categories:list[CategoryOut]
```
Values under `decimal(10, 2)`; tests compare prices numerically (`30.0`).

## Testing Strategy

| Layer | What | Approach |
|---|---|---|
| Unit | `slugify`/`unique_slug`; `ensure_exclusive_price` | direct helper tests; violation raises `ValueError` |
| Integration | endpoint: nested tree, empty menu, `price:null`/numeric, agotado inclusion, empty-category omission, ordering | TestClient over overridden sqlite session |
| Integration | seed + invariants | seed both price rules; slugs unique; invariant holds |
| Migration | `upgrade head` → `downgrade base` | Alembic command API on temp sqlite (Scope B) |

Strict TDD (RED-first) via `uv run pytest` from `apps/api`; in-memory SQLite + `create_all` + `dependency_overrides`, no external DB.

## Threat Matrix

**N/A** — no shell, subprocess, VCS/PR automation, or executable-file classification introduced. The FastAPI GET route is in-process application routing; `alembic`/`python -m scripts.seed` are developer-run CLI ops (documented in Migration/Rollout), not spawned by application code. All rows (docs-like paths, git selection, commit/push state, PR commands) `N/A` — no RED tests generated.

## Migration / Rollout
`alembic upgrade head` creates 3 tables; `alembic downgrade base` drops cleanly (schema-only). No feature flags. Rollback: revert PR + downgrade; seed-only, no consumers, no data loss.

## Budget Forecast
Functional slice (~430) + Alembic slice (~260) > 400 combined → **chained PRs**. Slice A: models+schemas+router+main+conftest+tests+seed (keep tests to ~16 focused cases, no separate fixture modules). Slice B: Alembic bootstrap + migration + cycle test. Each stays ≤400 reviewable.

## Open Questions
- None blocking. Minor: add one agotado demo row to seed? (optional, +3 lines — decide in apply).
