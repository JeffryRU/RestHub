## Exploration: Public Menu (public-menu)

### Current State

RestHub is a greenfield monorepo in scaffolding phase. The backend (`apps/api`) is a
minimal FastAPI application: `create_app()` factory, a single `/health` router, a
pydantic-settings `Settings` singleton, and a SQLModel engine + session dependency
(`core/db.py`). There are **no domain models, no Pydantic schemas, no Alembic
migration scripts, and no menu-related code**. `apps/web` (Next.js) is planned but
not scaffolded. Tests: pytest + httpx/Starlette TestClient, only `test_health.py`.

### Affected Areas

- `apps/api/src/resthub/core/db.py` — engine + session; test/dev DB strategy must plug in here.
- `apps/api/src/resthub/main.py` — new `public-menu` router must be registered; application factory.
- `apps/api/src/resthub/api/routes/` — new `menu.py` router (pattern: router-per-resource).
- `apps/api/src/resthub/core/config.py` — any menu-related settings (none expected for slice 1).
- `apps/api/pyproject.toml` — no dependency changes expected (SQLModel, alembic, pydantic already declared).
- `apps/api/` root — **Alembic has no `alembic/` dir or env.py yet**: must be bootstrapped for the migration.
- `apps/api/tests/` — new tests for the menu endpoint.
- `docker-compose.yml` — Postgres 17 already available for dev; tests should NOT depend on it (use in-memory SQLite).

### Approaches

1. **Single public read-model endpoint: `GET /public/menu`**
   Returns the full menu as a nested tree: ordered categories, each with its ordered,
   available products (id, name, description, price, image_url). Category and Product
   are SQLModel entities; Product has `category_id` FK and `sort_order`/`is_available`.
   - Pros: one round trip for the web client; mirrors exactly what a public menu page
     needs; simple to secure later (read-only, no auth in slice 1).
     N+1 avoided by fetching category+product rows and assembling the tree in Python.
   - Cons: single-purpose read model rather than generic CRUD REST.
   - Effort: Low–Medium.

2. **Separate REST resources: `/categories` and `/products`**
   Public read endpoints for each entity with FK lookup, consumed separately by the client.
   - Pros: more conventional resource REST; reusable for the admin panel later.
   - Cons: two round trips + client-side join for the menu page; more surface to test;
     doesn't match the "menu as one document" intent of the public app.
   - Effort: Medium.

3. **Menu as static/checked-in data (no DB)**
   Serve a curated JSON of the menu, edited by hand.
   - Pros: zero infra.
   - Cons: no path to admin management later; diverges from the SQLModel/Alembic stack
     decision; risks rework. Rejected as inconsistent with the roadmap.
   - Effort: Low.

### Recommendation

**Approach 1** (single `GET /public/menu` read model), with the following slice details:

- **Models** (`src/resthub/models/menu.py`): `Category` (id, name, slug, sort_order)
  and `Product` (id, category_id FK, name, description, price, sort_order,
  is_available, image_url nullable). SQLModel tables.
- **Pydantic response schemas** (`src/resthub/schemas/menu.py`): `CategoryOut`,
  `ProductOut`, `MenuOut` — surfaced via SQLModel `model_config`/Pydantic so the
  response never leaks internal columns.
- **Router** (`src/resthub/api/routes/menu.py`): `GET /public/menu`, no auth, tagged
  `public`. Returns only `is_available` products; orders by `sort_order`.
- **DB/bootstrap**: bootstrap Alembic (`alembic init`, env.py wired to Settings) and
  generate the initial migration; `create_all` only in tests. Seed data via a dev
  migration or a seed script so the endpoint is useful locally.
- **Tests**: in-memory SQLite + `create_all` + session dependency override; cover
  empty menu, nested shape, ordering, and `is_available` filtering. TDD: Red first.
- **Out of scope (slice 1)**: admin CRUD, auth, image upload, availability scheduling,
  i18n, web frontend, realtime. These become follow-up changes.

### Risks

- **Alembic bootstrap on greenfield** is new setup with no prior migration to copy;
  env.py must read `Settings.database_url`. Mitigation: reference the standard
  SQLModel/Alembic template and verify a clean `alembic upgrade head` + `downgrade base`.
- **Test DB divergence** (SQLite vs Postgres): minor for this slice (numeric/decimal
  price), acceptable; keep Postgres for dev so the migration path is exercised.
- **N+1 risk** if the tree is assembled naively: avoided by collecting all rows in one
  query per entity (two queries total) and grouping in Python.
- **Scope creep** toward admin CRUD/auth: explicitly deferred to keep the first slice
  reviewable (well under the 400-line budget).

### Ready for Proposal

Yes. The orchestrator should tell the user: slice 1 lands `GET /public/menu` with
Category+Product SQLModel models and Alembic bootstrap, tests first, no auth, no admin,
with local seed data; admin CRUD/auth are follow-up changes.
