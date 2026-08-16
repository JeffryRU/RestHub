# Exploration: Web Public Menu (web-public-menu)

Scaffolding `apps/web` for the public menu — mobile-first, Clean + Screaming Architecture.

## Current State

- The repo has **no JS tooling at all**: no root `package.json`, no workspace file, no lockfile. `apps/` contains only `apps/api` (Python/UV). `apps/web` does not exist.
- The backend is live with exactly two routes:
  - `GET /health` → `{"status": "ok"}` (`apps/api/src/resthub/api/routes/health.py`)
  - `GET /public/menu` → `MenuOut` (`apps/api/src/resthub/api/routes/menu.py`), two grouped SQLModel queries returning nested `categories → products → variants`.
- The response contract is already formally specified in `openspec/specs/public-menu/spec.md`: `price: null` on varianted products, agotado (`is_available: false`) items **included, not filtered**, empty categories omitted, `sort_order` ascending at every level.
- `main.py` wires `FastAPI` with the default `openapi_url` (`/openapi.json`) and `CORSMiddleware` with `allow_origins=settings.cors_origins`, defaulting to `["http://localhost:3000"]`.
- `AGENTS.md` already pins TS/React review rules for `apps/web`: const/let (never var), functional components with named exports, no `any`.
- The documented dev path (`docker compose up -d` + uvicorn against Postgres) is **not runnable on this machine**: Docker is absent and `psycopg` is not a declared dependency. The working path is a SQLite `DATABASE_URL` override.

## Affected Areas

- `apps/web/` (new) — the entire scaffold.
- `apps/api/src/resthub/core/config.py` — `cors_origins` already matches Next.js's default dev port; no backend change needed for this slice.
- `openspec/config.yaml` — context should move from "planned" to actual once scaffolded.
- `openspec/specs/public-menu/spec.md` — the authoritative contract the frontend must *render* faithfully, not merely fetch.

## Approaches

### 1. Scaffolding

| Approach | Pros | Cons | Effort |
|---|---|---|---|
| **`create-next-app` then prune** (recommended) | Known-good `next.config`, `tsconfig`, Tailwind v4 zero-config pipeline, ESLint flat config, Turbopack dev script all correct first try; detects the existing `.git` and does not nest a repo | Dumps a demo page, sample SVGs and a boilerplate README to delete; the CLI has no concept of Screaming Architecture, so the domain restructure is manual either way | Low |
| Hand-write every config | No cruft; domain-first from the first commit | Real risk of misconfiguring Tailwind v4's PostCSS plugin or App Router path aliases; re-derives what the CLI gets right | Medium |

Flags: `--typescript --tailwind --eslint --app --no-src-dir --import-alias "@/*"`.

**Open decision for the proposal**: package manager. No lockfile exists anywhere in the repo, so `apps/web` sets the precedent project-wide. Decide explicitly rather than defaulting silently.

### 2. Folder architecture — Clean + Screaming vs App Router

Next.js App Router's `app/` directory is a **framework-imposed routing contract**: folder names under `app/` become URL segments and cannot be renamed to scream business domain. That constraint cannot be worked around — but it does not need to be, provided `app/` stays deliberately thin (composition and wiring only) and the real domain logic lives in a sibling directory that Screaming Architecture actually gets to name.

```
apps/web/
  app/                              # routing shell ONLY — thin, framework layer
    layout.tsx
    page.tsx
    menu/
      page.tsx                      # composition root
      loading.tsx
      error.tsx
    globals.css
  domains/
    menu/                           # business domain — screams "menu"
      domain/          types.ts     # entities + invariants, pure, no fetch/framework
      application/     get-public-menu.ts
      infrastructure/  menu-api.ts  # the ONLY file that knows fetch/HTTP/caching
      presentation/    category-section.tsx, product-card.tsx, variant-list.tsx
  shared/
    ui/                             # generic primitives, not domain-specific
    lib/
  public/
  next.config.ts
  tsconfig.json
  package.json
```

Dependency rule: `presentation/` and `application/` depend only on `domain/`; `infrastructure/` alone touches HTTP; `app/` depends on `application/` + `presentation/` and never the reverse. Nothing under `domains/` imports from `app/`.

| Approach | Pros | Cons |
|---|---|---|
| **Sibling `domains/` outside `app/`** (recommended) | Dependency direction is enforced by file placement; scales when orders/kitchen/admin arrive without route coupling; domain code is unit-testable with no Next.js runtime | One thin pass-through per route; the team must learn that `app/` is boring on purpose |
| Private underscore folders (`app/menu/_domain`) | Full colocation; uses a built-in framework convention | Ties domain location to a URL segment that will not always map 1:1 — an admin screen editing menu data would fragment the menu domain across two route trees |
| Flat technical-first `src/` | Zero learning curve | Directly violates the stated constraint; listed only for contrast |

**Tension worth recording**: `vercel-react-best-practices` argues against barrel `index.ts` re-exports for bundle analyzability, while Clean Architecture commonly uses a domain barrel as its public surface. Resolution for this slice: import directly from `domains/menu/application/get-public-menu`, skip the barrel entirely. With one consumer and one domain it buys nothing.

Only `domains/menu` and `shared/` get created now. Screaming Architecture is validated by naming what exists, not by stubbing empty `orders/`, `kitchen/`, `admin/` folders.

### 3. Server vs Client boundary

The public menu is read-only and anonymous — the textbook Server Component case. `app/menu/page.tsx` is an `async` Server Component calling the application layer, which calls infrastructure, which fetches server-side. Presentation components receive shaped props and never fetch.

**Easy-to-miss detail**: that fetch runs server-to-server, so it **never exercises the backend's `CORS_ORIGINS`**. CORS only governs browser-initiated cross-origin requests. A working `/menu` page is therefore *not* evidence that CORS is correctly wired for any future client-side call.

| Strategy | Behavior | Fit |
|---|---|---|
| `force-cache` (default) | Static until redeploy | Poor — `is_available` can flip mid-service |
| **`next: { revalidate: 30–60 }`** | Time-bounded staleness, no extra infra | **Recommended** |
| `no-store` | Always fresh, forces dynamic rendering | Correct but forfeits CDN caching on every view |
| `tags` + `revalidateTag` | On-demand invalidation after a write | Not actionable — no admin write endpoint exists yet |

Future interactivity belongs in the smallest possible leaf Client Component, never a whole-page conversion.

### 4. Contract coupling

| Approach | Pros | Cons |
|---|---|---|
| **Hand-written types** (recommended for this slice) | No tooling or CI step to maintain; proportionate to a 4-type, already-spec'd contract | Silent drift risk if the backend schema changes; cost re-accrues as endpoints multiply |
| Generate from `/openapi.json` | Types cannot drift; scales as the surface grows; some tools also generate a typed client | Needs the backend reachable at generation time or a checked-in snapshot; one more dev-loop step; generated names still need a mapping layer to keep wire shape out of `presentation/` |

Clean Architecture already confines wire types to `infrastructure/`, so the blast radius of either choice is one file. Revisit generation when the second domain's endpoints land.

### 5. Mobile-first constraints

- Tailwind base styles unprefixed, layering `sm:`/`md:`/`lg:` upward — never desktop-first overrides.
- Touch targets ≥44–48px on anything tappable.
- Single-column scannable list; the 3-level nesting must degrade gracefully — compact inline variant badges rather than a table.
- `image_url` is nullable in the existing contract, so the no-image case is a real modeled condition, not a hypothetical. `product-card.tsx` must handle it deliberately.
- Server rendering with ISR ships pre-rendered HTML — no client fetch waterfall on first paint, which matters most on mobile networks.
- No hover-dependent affordances.

## Recommendation

1. Scaffold with `create-next-app`, then prune.
2. Adopt the sibling `domains/` tree; `app/` stays thin. Create only `domains/menu` and `shared/`.
3. `app/menu/page.tsx` as a Server Component with 30–60s revalidation. No client component, no client data library for this slice.
4. Hand-write the four contract types in `infrastructure/`, mapped to `domain/` types at the boundary.
5. Mobile-first Tailwind, ≥44px targets, deliberate nullable-image handling, single-column base layout.

## Risks

- No package-manager precedent exists repo-wide; this change decides it for everyone.
- The local dev loop depends on the SQLite `DATABASE_URL` override — a contributor who follows the README and runs `docker compose up` first will get stuck.
- The Clean/Screaming convention is **not self-enforcing**. Nothing stops a future contributor from putting `fetch` directly in `app/menu/page.tsx`. Folder naming alone does not solve this; a lint rule or review checklist item is needed later.
- Agotado items are included by explicit backend contract — the frontend must render that state, not filter it.
- `CORS_ORIGINS` correctness stays unverified after this slice, because a Server Component fetch never exercises it.

## Ready for Proposal

Yes. Scope is well-bounded: public menu, read-only, mobile-first, one domain. Two decisions must be made explicitly in the proposal rather than defaulted silently:

- **(a)** package manager for `apps/web`'s first lockfile;
- **(b)** confirming the sibling `domains/` tree as the binding architecture decision before any code is written.
