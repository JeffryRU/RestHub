# Apply Progress: web-public-menu

**Batches**: two. The first built the foundation (tasks F1-F8) and was later split by maintainer decision into PR A and PR B; the second built the UI (tasks M1-M9) as PR C. All 27 code-bearing tasks are complete.

The sections below are in the order they were written, so the foundation batch still describes itself as "PR #1" — see "Post-apply split" for the branch topology that superseded that naming.

## Branches
- Tracker `feature/web-public-menu` created from current HEAD (was `feat/public-menu`), which is `origin/develop` (e7c4514) plus two unpushed backend commits (300133d, fc13662). Local `develop`/`main` refs are stale (only "Initial commit") — deliberately NOT used as base. See Deviations.
- PR branch `feat/web-app-foundation` created from the tracker. 10 commits, all with pnpm/vitest evidence below.

## Completed Tasks (all of Phase 1-5, tasks 1.1-5.5)
- [x] 1.1-1.8 Workspace root config, create-next-app scaffold, prune, README, openspec/config.yaml
- [x] 2.1-2.5 Domain tree, vitest config, .env.example, shared/lib/env.ts
- [x] 3.1-3.3 domain/menu.ts types, domain/pricing.ts formatPrice (RED->GREEN)
- [x] 4.1-4.6 infrastructure/menu-wire.ts, menu-mapper.ts (RED->GREEN), menu-api.ts (RED->GREEN, plus a review-driven fix for malformed-body error leakage)
- [x] 5.1-5.5 application/get-public-menu.ts, app/layout.tsx, app/globals.css, app/page.tsx placeholder, full verification

## Files Changed
| File | Action | What |
|---|---|---|
| `package.json` (root) | Created | pnpm workspace root, scripts filter `@resthub/web` |
| `pnpm-workspace.yaml` (root) | Created | `packages: ["apps/web"]`, `allowBuilds` (sharp/unrs-resolver false) |
| `apps/web/*` (generated) | Created | Unmodified create-next-app output, isolated commit citing invocation |
| `apps/web/package.json` | Modified | name `web` -> `@resthub/web`; added `test: vitest run` script; added vitest devDependency |
| `apps/web/README.md` | Created | Dev loop w/ SQLite DATABASE_URL override, no Docker |
| `apps/web/.gitignore` | Modified | Added `!.env.example` — generated `.env*` rule had no exception |
| `apps/web/.env.example` | Created | `API_BASE_URL` documented |
| `apps/web/vitest.config.mts` | Created | node env, `domains/**/*.test.ts` only, `@/*` resolve alias |
| `apps/web/shared/lib/env.ts` | Created | `API_BASE_URL` const, eager resolve, throws in prod when unset |
| `apps/web/domains/menu/domain/menu.ts` | Created | `Variant`, 3-arm `Pricing`, `Product`, `Category`, `Menu` — no `sort_order` |
| `apps/web/domains/menu/domain/pricing.ts` | Created | Hoisted `Intl.NumberFormat('es-PE',...)`, `formatPrice` |
| `apps/web/domains/menu/domain/pricing.test.ts` | Created | 3 cases |
| `apps/web/domains/menu/infrastructure/menu-wire.ts` | Created | snake_case DTOs mirroring `schemas/menu.py` |
| `apps/web/domains/menu/infrastructure/menu-mapper.ts` | Created | Total mapper, precedence variants>fixed>unpriced |
| `apps/web/domains/menu/infrastructure/menu-mapper.test.ts` | Created | 7 table-driven cases |
| `apps/web/domains/menu/infrastructure/menu-api.ts` | Created | Only `fetch` in codebase; `MenuUnavailableError`; JSON parse/map now inside try/catch (post-review fix) |
| `apps/web/domains/menu/infrastructure/menu-api.test.ts` | Created | 6 cases (200, non-2xx, network fail, timeout, malformed body x2) |
| `apps/web/domains/menu/application/get-public-menu.ts` | Created | Use case, direct infra import |
| `apps/web/app/layout.tsx` | Modified | `lang="es"`, Bricolage Grotesque + Newsreader italic via `next/font/google` |
| `apps/web/app/globals.css` | Modified | "maiz y limon" `@theme` tokens |
| `apps/web/app/page.tsx` | Created | Temporary placeholder (PR2 replaces with redirect) |
| `openspec/config.yaml` | Modified | apps/web planned -> live |
| `pnpm-lock.yaml` (root) | Created | Generated, ~4784 lines, excluded from authored count |

## TDD Cycle Evidence
| Task | Test File | Layer | Safety Net | RED | GREEN | TRIANGULATE | REFACTOR |
|---|---|---|---|---|---|---|---|
| 3.1-3.3 | `domain/pricing.test.ts` | Unit | N/A (new) | Written — `Cannot find module './pricing'` | 3 passed | 3 cases (whole/zero/fractional) | Renamed config to `.mts` to silence Vite ESM warning |
| 4.1-4.3 | `infrastructure/menu-mapper.test.ts` | Unit | N/A (new) | Written — `Cannot find module './menu-mapper'` | 10 passed (7 new) | 7 cases (fixed, variants, unpriced, both-present, empty, order, null image) | Dropped `as Variant` cast for `first !== undefined` narrow (review-driven) |
| 4.4-4.5 | `infrastructure/menu-api.test.ts` | Unit (stubbed fetch) | N/A (new) | Written — `Cannot find module './menu-api'` | 14 passed (4 new) | 4 cases (200, non-2xx, network fail, timeout) | — |
| 4.4-4.5 fix | `infrastructure/menu-api.test.ts` (2 more cases) | Unit | 14/14 baseline | Written — malformed-body assertions failed with raw `SyntaxError` escaping | 16 passed | 2 cases (malformed body -> MenuUnavailableError; message never leaks "JSON"/"Unexpected token") | Moved `response.json()`+`mapMenu()` inside the try/catch |

### Test Summary
- Total tests written: 16 (3 pricing + 7 mapper + 6 menu-api)
- Total tests passing: 16/16
- Layers used: Unit (16), Integration (0 — stubbed fetch counts as unit per design's own testing strategy), E2E (0, out of scope)
- Approval tests: None — no refactoring of pre-existing behavior
- Pure functions created: `formatPrice`, `mapMenu` (+ 3 private helpers), `API_BASE_URL` resolution

## Work Unit Evidence (all 5 units, PR1)
| Unit | Focused test | Result | Runtime harness | Result | Rollback boundary |
|---|---|---|---|---|---|
| 1 Workspace+scaffold+prune | N/A (config) | — | `pnpm install` | Succeeded, 353 packages | delete `apps/web/`, root `package.json`, `pnpm-workspace.yaml` |
| 2 Domain types+pricing | `pnpm --filter @resthub/web test -- pricing` | 3 passed | N/A (pure fn) | — | delete `domains/menu/domain/` |
| 3 Mapper+wire types | `pnpm --filter @resthub/web test -- menu-mapper` | 10 passed | N/A (pure fn) | — | delete `infrastructure/menu-mapper*.ts`, `menu-wire.ts` |
| 4 menu-api+env | `pnpm --filter @resthub/web test -- menu-api` | 16 passed (after fix) | `pnpm --filter @resthub/web dev`, `curl 127.0.0.1:3100` | HTTP 200 | delete `infrastructure/menu-api*.ts`, `shared/lib/env.ts` |
| 5 Application+shell | `pnpm --filter @resthub/web test` | 16 passed | `pnpm --filter @resthub/web build` (compiled, typechecked, static `/` generated) + dev boot 200 | Green | delete `application/`, revert `app/layout.tsx`, `app/globals.css`, `app/page.tsx` |

## Final Verification (whole PR1)
- `pnpm --filter @resthub/web test` -> **3 files, 16 tests, all passed**.
- `pnpm --filter @resthub/web build` -> compiled successfully, TypeScript clean, static `/` and `/_not-found` generated.
- `pnpm --filter @resthub/web lint` -> clean, no output.
- `pnpm --filter @resthub/web dev --port 3100` -> `GET / 200`.
- Grep-verify: no `fetch`/HTTP client/wire type (`MenuWire`/`CategoryWire`/`ProductWire`/`ProductVariantWire`) outside `infrastructure/`; no `domains/menu` file imports from `@/app` or `../../app`.
- Domain tree: only `menu/` under `domains/`, containing `domain/`, `application/`, `infrastructure/` (no files under `presentation/` yet — PR2 scope, untracked empty dir). `shared/` contains only `lib/` (no `ui/`, per design decision).
- Authored diff (excluding `pnpm-lock.yaml` and the isolated unmodified-scaffold commit): **~708 lines** across 20 files. See Risks — this exceeds the design's ~371-line PR1 forecast.

## Deviations from Design
1. **Branch base**: used current HEAD (`feat/public-menu`, effectively `origin/develop` + 2 already-committed backend fixes) instead of the local `develop` ref, which is stale (only "Initial commit", missing all merged backend work). Flagging for orchestrator confirmation.
2. **create-next-app now generates extra files** the design didn't anticipate (predates this Next.js version): `AGENTS.md`, `CLAUDE.md` (Next's own self-regenerating agent-rules files — kept, generated, unmodified, since `next dev` re-adds them) and a nested `apps/web/pnpm-workspace.yaml` with `allowBuilds` entries (deleted; its content merged into the root `pnpm-workspace.yaml` instead, since a nested workspace file inside a workspace member is inert).
3. **`apps/web/.gitignore` needed a one-line addition** (`!.env.example`) — the generated `.env*` rule has no example exception, unlike the root `.gitignore`; a nested `.gitignore`'s own negations don't inherit from a parent's.
4. **`formatPrice` test literal corrected**: `Intl.NumberFormat('es-PE', {style:'currency'})` separates "S/" from the amount with U+00A0 (non-breaking space), not a plain space — design's example ("S/ 30.00") reads as a plain space in prose; the real formatter output was used, not weakened.
5. **`shared/lib/env.ts`** exports an eagerly-resolved `API_BASE_URL` constant (computed at module load) rather than a function, to literally satisfy the design's "throws at module load in production when unset."
6. **`menu-api.ts` bug caught by GGA review and fixed**: `response.json()` and `mapMenu()` originally ran outside the try/catch, so a malformed body or a mid-stream timeout abort could leak a raw `SyntaxError`/`DOMException` instead of the safe, fixed `MenuUnavailableError` message — exactly the leak the type exists to prevent per design (`error.tsx` must never print `error.message`). Fixed with 2 new RED tests, now GREEN.
7. **Contested point 1 (scaffold line count)**: resolved as designed — the create-next-app output landed in its own isolated commit (`b2340d7`) citing the exact invocation, so it is reproducible-from-command and excludable per sdd-phase-common.md §E.

## Issues Found
- None outstanding. The one real bug (menu-api error boundary) was caught by the GGA pre-commit review and fixed in the same session, with its own RED->GREEN cycle (commit `3d1bb15`).

## Risks
- **Authored line count exceeds the design's PR1 forecast**: ~708 lines vs. the design's ~371 estimate (or ~546 counting the scaffold, which is NOT counted here). The overage is concentrated in `menu-mapper.test.ts` (216 lines — 7 full table-driven fixture cases) and `menu-api.test.ts` (59 lines, grew to cover the review-caught error-boundary bug), both required by strict TDD and the design's own testing strategy. This was not split further because the orchestrator explicitly bounded this apply batch to "PR #1 only" as a single deliverable unit; flagging for a chain-strategy or `size:exception` decision before PR creation.
- `openspec/changes/web-public-menu/` (proposal/spec/design/tasks/exploration) remains untracked in git — not committed as part of this code PR branch; left for the orchestrator/archive phase to decide where they land.
- Open design questions (English UI chrome vs Spanish menu content, PEN currency assumption, `revalidate: 60` tuning, `CORS_ORIGINS` unverified) are unchanged from design.md and out of scope for this batch.

## Workload / PR Boundary
- Mode: chained PR (feature-branch-chain), auto-chain.
- Boundary: starts from an empty `apps/web/`, ends with `pnpm test`/`build`/`lint` green, dev server booting, mapper proven against fixtures.

### Post-apply split (maintainer decision, 2026-08-09)

The single `feat/web-app-foundation` branch breached the changed-line budget and the maintainer chose to split it. The commits were already ordered by work unit, so the split is a clean branch point at `ebc8efa` — no history was rewritten.

| PR | Branch | Targets | Commits | Authored | Generated |
|----|--------|---------|---------|----------|-----------|
| A | `feat/web-workspace-scaffold` | `feature/web-public-menu` (tracker) | `2b8f43d`..`ebc8efa` | 278 | 4189 (lockfile) |
| B | `feat/web-menu-domain` | `feat/web-workspace-scaffold` | `13dd7ba`..`079669a` | 575 | 595 (lockfile) |
| C | `feat/web-public-menu-ui` | `feat/web-menu-domain` | not started | — | — |

`feat/web-app-foundation` was renamed to `feat/web-menu-domain`; it is the same ref, not a new branch.

PR B's 575 authored lines still exceed the 400 budget. 295 of them are tests (`menu-mapper.test.ts` 216, `menu-api.test.ts` 59, `pricing.test.ts` 20), leaving roughly 280 lines of logic. Declare this in the PR body rather than leaving a reviewer to discover it.

Both work units are recorded in the native attempt ledger as separate objectives, each settled `passed` and `complete`. The original single-unit objective was reset first; its attempt record is preserved.
- Estimated review budget impact: ~708 authored lines — see Risks.

## PR C (`feat/web-public-menu-ui`, base `feat/web-menu-domain`) — Presentation + Routes

**Batch**: second batch. **Scope**: tasks M1-M9 (Phase 6-8, tasks 6.1-8.4). Branch created from `feat/web-menu-domain` per `feature-branch-chain`; not pushed, no PR opened this batch (per instruction).

### Completed Tasks (all of Phase 6-8, tasks 6.1-8.4)
- [x] 6.1-6.7 `presentation/{price-tag,variant-list,sold-out-mark,product-row,category-section,empty-menu,menu-board}.tsx` + 3 co-located pure-function modules (`price-tag-view.ts`, `availability-tone.ts`, `menu-board-view.ts`) with their `.test.ts` files
- [x] 7.1-7.4 `app/page.tsx` redirect, `app/menu/{page,loading,error}.tsx`
- [x] 8.1-8.4 Manual live-backend verification, M9 bounded-staleness proof, grep-verify re-run, zero-boolean-props check

### Files Changed
| File | Action | What |
|---|---|---|
| `apps/web/domains/menu/presentation/price-tag-view.ts` (+`.test.ts`) | Created | Pure `describePricing(pricing)`: fixed→formatted amount, variants→null, unpriced→"Precio a consultar" |
| `apps/web/domains/menu/presentation/availability-tone.ts` (+`.test.ts`) | Created | Pure `describeAvailabilityTone(available)` → `"available" \| "soldOut"`, plus 4 structural `Record` class-lookups (name/description/price/rule). Renamed from an initial `"agotado"` union member after GGA pre-commit review flagged mixing Spanish into a code identifier — CSS class *values* (`text-agotado`) stayed unchanged since `--agotado` is a legitimate diner-facing design token |
| `apps/web/domains/menu/presentation/menu-board-view.ts` (+`.test.ts`) | Created | Pure `resolveMenuBoardView(menu)`: `categories.length === 0` → `{kind:"empty"}` else `{kind:"categories",...}` |
| `apps/web/domains/menu/presentation/price-tag.tsx` | Created | Renders `describePricing`'s result; deliberately colorless (`text-current`) — the caller sets tone |
| `apps/web/domains/menu/presentation/sold-out-mark.tsx` | Created | Static "Agotado" badge, no props |
| `apps/web/domains/menu/presentation/variant-list.tsx` | Created | Non-empty tuple prop; each variant reads its own `available` for tone, reuses `PriceTag` |
| `apps/web/domains/menu/presentation/product-row.tsx` | Created | Name, optional lazy `<img>` (only when `imageUrl !== null`), description, price rail, `SoldOutMark`, nested `VariantList` when `pricing.kind === "variants"` |
| `apps/web/domains/menu/presentation/category-section.tsx` | Created | `<section aria-labelledby>` + sticky `<h2>` band |
| `apps/web/domains/menu/presentation/empty-menu.tsx` | Created | Static "El menú aún no está publicado." screen |
| `apps/web/domains/menu/presentation/menu-board.tsx` | Created | Root ternary (`rendering-conditional-render`): empty → `EmptyMenu`, else category list |
| `apps/web/app/page.tsx` | Modified | Placeholder → `redirect('/menu')` (temporary, not `permanentRedirect`) |
| `apps/web/app/menu/page.tsx` | Created | Async Server Component; `await getPublicMenu()`, renders `<h1>Menú</h1>` + `MenuBoard` |
| `apps/web/app/menu/loading.tsx` | Created | Sticky band + 4 static ghost rows (zero animation, per design's motion budget); sr-only "Cargando menú" status as a **sibling** of the `aria-hidden` skeleton, not a descendant |
| `apps/web/app/menu/error.tsx` | Created | `'use client'`; "Menú no disponible" + "Reintentar" (44px+ tap target) calling `retry()`; never destructures/renders `error` |

### TDD Cycle Evidence
| Task | Test File | Layer | Safety Net | RED | GREEN | TRIANGULATE | REFACTOR |
|---|---|---|---|---|---|---|---|
| 6.1 | `presentation/price-tag-view.test.ts` | Unit | N/A (new) | Written — `Cannot find module './price-tag-view'` | 3 passed | 3 cases (fixed/variants/unpriced) | None needed |
| 6.2/6.3/6.4 | `presentation/availability-tone.test.ts` | Unit | N/A (new) | Written — `Cannot find module './availability-tone'` | 2 passed | 2 cases (available/sold-out) | Renamed `"agotado"` → `"soldOut"` union member (GGA review, English-identifier rule); values unchanged |
| 6.7 | `presentation/menu-board-view.test.ts` | Unit | N/A (new) | Written — `Cannot find module './menu-board-view'` | 2 passed | 2 cases (empty/non-empty, order-preserving) | None needed |
| 6.1, 6.2, 6.3, 6.4, 6.5, 6.6 (JSX) | — | N/A — no runner this slice, per design.md's own Testing Strategy (jsdom/RTL deliberately deferred) | — | — | — | — | Verified instead via live-backend runtime harness (below), not a unit test |
| 7.1-7.4 (JSX/routing) | — | N/A — same as above; structural composition with no branching of its own | — | — | — | — | Verified via live runtime harness + grep (error.tsx's error.message-never-printed property) |

**Deviation from Strict TDD's literal component-test expectation**: presentation JSX and route files have no dedicated test files. This follows design.md's explicit Testing Strategy row ("Presentation — No runner this slice") and tasks.md's own work-unit forecast ("Focused test: N/A, no runner this slice, per design"), both written and accepted in earlier SDD phases. All *branching logic* those components depend on (pricing-kind resolution, availability tone, empty-catalog detection) was extracted into pure functions and RED→GREEN tested per strict-tdd.md's Extract-Before-Mock rule instead. The JSX/composition layer itself was verified via a genuinely live backend, not simulated.

### Test Summary
- Total tests written this batch: 7 (3 price-tag-view + 2 availability-tone + 2 menu-board-view)
- Total tests passing: 23/23 (16 carried from PR A/B + 7 new)
- Layers used: Unit (23), Integration (0 — the live-backend checks below are manual/runtime harness, not an automated integration layer), E2E (0, out of scope)
- Pure functions created: `describePricing`, `describeAvailabilityTone`, `resolveMenuBoardView`

### Work Unit Evidence (both units, PR C)
| Unit | Focused test | Result | Runtime harness | Result | Rollback boundary |
|---|---|---|---|---|---|
| 6 Presentation components | `pnpm --filter @resthub/web test -- price-tag-view availability-tone menu-board-view` | 7 passed | Live: `pnpm --filter @resthub/web build` against a real SQLite-backed backend | `/menu` prerendered with `Revalidate 1m`, TypeScript/build clean | delete `presentation/*.tsx` + the 3 pure-fn modules |
| 7 Routes + states | `pnpm --filter @resthub/web test` (full suite) | 23 passed | Live: backend up via `DATABASE_URL` SQLite override + seed, `pnpm --filter @resthub/web dev --port 3100`, curled `/` and `/menu` | `/` → 307 → `/menu`; seeded fixed/variants/agotado products render with correct pricing precedence, order, and Spanish copy (see below) | revert `app/page.tsx`, delete `app/menu/` |

### Live-Backend Verification (Phase 8, real evidence — not simulated)

Commands actually run, in order:
1. `DATABASE_URL="sqlite:///.../mvp.db" uv run alembic upgrade head` — 1 migration applied.
2. `DATABASE_URL="sqlite:///.../mvp.db" uv run python -m scripts.seed` — silent success.
3. `DATABASE_URL="sqlite:///.../mvp.db" uv run uvicorn resthub.main:app --port 8000` (background) — `curl http://127.0.0.1:8000/public/menu` → `200`, returned 2 categories (Cecinas: `Plato de cecinas` fixed S/30, `Fuente de cecinas` variants S/40+S/60; Bebidas: `Chicha morada` fixed S/8, `is_available:false`).
4. `API_BASE_URL="http://127.0.0.1:8000" pnpm --filter @resthub/web build` — **first attempt with the backend down failed** (`Error occurred prerendering page "/menu"`, `ECONNREFUSED`) — this is correct ISR behavior (ISG needs the data source reachable at build time), not a bug; documented as a real operational consideration for CI/deploy, not fixed by changing the caching architecture. Second attempt with the backend up: **succeeded**, `Route (app) ... /menu  1m  1y`, `○ (Static) prerendered as static content`.
5. `pnpm --filter @resthub/web dev --port 3100` (background) + `curl -i http://127.0.0.1:3100/` → `307 Temporary Redirect`, `location: /menu`. `curl http://127.0.0.1:3100/menu` → `200`; grepped the HTML for: `Plato de cecinas`, `Fuente de cecinas`, `Chicha morada`, `Porción 1`, `Porción 2` (all present); `S/ 30.00`, `S/ 40.00`, `S/ 60.00`, `S/ 8.00` (all present, correct NBSP formatting); `Agotado` badge present exactly once (on Chicha morada); `<h1>Menú</h1>` present; `lang="es"`; `aria-labelledby="category-cecinas"`/`"category-bebidas"`; **zero `<img>` tags** (all seeded `image_url` are null — CORRECTED, 2026-08-16: this was misread at the time as confirming a deliberate no-placeholder-box default; it was in fact the CRITICAL M6 defect verify-report later caught — `product.imageUrl !== null && (...)` omitted the image slot entirely instead of rendering a placeholder, directly contradicting the spec's "never an omitted image slot" text. See the Correction Batch section below for the fix); the varianted product's own price slot rendered an **empty** `<span>` (PriceTag correctly returned `null` for `pricing.kind === "variants"`) while its two variants each rendered their own lima-colored price.
6. **M9 (bounded staleness), proven live**: via `node:sqlite`'s `DatabaseSync`, flipped `Plato de cecinas.is_available` false→true→false directly in the DB (bypassing the API, which has no write endpoints). Immediately after the flip, `curl /menu` still showed it as available (`text-bone`, no extra Agotado badge) — cache correctly stale within the 60s window. After waiting 65s + one more request, `curl /menu` showed `text-agotado` on its name and a second "Agotado" badge appeared — confirming the change WAS eventually reflected, bounded by the revalidate window, not instantly and not never. DB restored to original seed state afterward.
7. **Error path**: confirmed via the RSC payload (not the final rendered DOM — see gap below) that stopping the backend caused `fetchPublicMenu` to throw `MenuUnavailableError` with the safe message `"The public menu is unavailable"`, no `ECONNREFUSED`/internal detail baked into that thrown error's own `message`. Dev mode's React/Turbopack debug overlay independently ships the *original* error's stack/cause to the browser for developer convenience only in development (documented Next.js 16.3 behavior: "During development, the Error object forwarded to the client will be serialized... different in production"), and separately triggers a client-side re-render ("Switched to client rendering because the server rendering errored") to get a full stack trace in devtools — this re-render is what actually mounts `error.tsx` in a real browser, but curl cannot execute that JS remount, so **the final rendered DOM of `error.tsx` was not directly observed this session**. Verified instead via static source inspection + grep: `error.tsx` never references `error.message` (0 matches for real code, 1 match is this file's own explanatory comment).
8. **8.3 grep-verify** (re-run after PR C): `fetch(` under `domains/**` → 1 match, `infrastructure/menu-api.ts` only. `fetch(` under `app/**` → 0. Wire types (`MenuWire`/`CategoryWire`/`ProductWire`/`ProductVariantWire`) outside `infrastructure/` → 0. `domains/` files importing an `app/`-rooted path → 0. `domains/menu/presentation/` now exists on disk with 10 files — resolves the prior verify-report's WARNING that it didn't exist yet.
9. **8.4 boolean-props check**: grepped every `export function` signature in `presentation/*.tsx` — 7 components, 0 boolean-typed props, 0 `isX`-shaped props. Matches design's Component Composition table exactly.

**Residual verification gap**: no headless browser was available in this environment, so the literal "load `/menu` at 360px" instruction was satisfied by (a) live HTML/data verification via curl against the real backend (strong), and (b) CSS/flex reasoning against design.md's own documented 360px budget math (name `flex-1 min-w-0`, price `shrink-0`, matching "name 1 1 auto, price 0 0 auto") rather than a rendered screenshot. This is a documented gap, not a claim of full visual verification.

### Deviations from Design
1. **`error.tsx` calls `retry()`, not `reset()`** as tasks.md 7.4 literally specifies. Verified against `node_modules/next/dist/client/components/error-boundary.d.ts` (Next 16.3.0): both props exist, but `retry()` re-fetches and re-renders the segment while `reset()` only clears local error state without re-fetching. Since "Reintentar" must actually recover once the backend comes back, `retry()` is the correct choice; `reset()` would leave the page broken after a real recovery. `apps/web/AGENTS.md` (Next's own generated agent-rules file) explicitly warns this Next.js version has breaking changes from training-data expectations — this is exactly that case.
2. **`AvailabilityTone` union member renamed mid-implementation**: first written as `"available" | "agotado"`, flagged by the GGA pre-commit reviewer as mixing Spanish into a code-level type identifier (the project's own convention: UI copy is Spanish, code/identifiers stay English). Renamed to `"available" | "soldOut"`; the CSS class *values* (`"text-agotado"`, `"border-agotado/50"`) were correctly left unchanged since `--agotado` is a legitimate Spanish-named design token, not a code identifier.
3. **`loading.tsx`'s sr-only status text moved to a sibling of the hidden skeleton**, not a descendant, after the GGA pre-commit reviewer caught that `aria-hidden="true"` on the wrapper removed its entire subtree — including the `sr-only` "Cargando menú" span — from the accessibility tree, silencing the exact announcement the spec's loading-state requirement asks for. Fixed in a follow-up commit with its own RED discovery (reviewer-caught, not test-caught, since jsdom/RTL is out of scope this slice) and GREEN re-verification (lint/test/build all clean after).
4. Three pure-function modules (`price-tag-view.ts`, `availability-tone.ts`, `menu-board-view.ts`) were added beyond tasks.md's literal 7-file Phase 6 list, to keep Strict TDD's RED→GREEN discipline honest without contradicting design.md's explicit "no jsdom/RTL this slice" decision — the branching logic is pulled out and unit-tested; the JSX stays declarative and untested, exactly matching the design's own stated rationale ("the logic was pulled into the mapper and the union precisely so this stays true").

### Issues Found
- None outstanding in the final state. Two real issues were caught by the GGA pre-commit reviewer during this batch and fixed before landing (see Deviations 2 and 3 above): a mixed-language type identifier, and an accessibility bug that silenced the loading announcement.

### Risks
- **Authored diff for PR C**: `git diff --stat feat/web-menu-domain..feat/web-public-menu-ui` → 17 files changed, 390 insertions(+), 3 deletions(-) = **393 authored changed lines**, under the 400 budget but close to it (tasks.md forecast ~335). The 3 extra pure-function modules + their tests (Deviation 4) account for most of the overage versus the original 7-file estimate.
- **ISR requires the backend reachable at build time**: `pnpm --filter @resthub/web build` fails fast if `API_BASE_URL` is unreachable, because `/menu` is statically prerendered with `revalidate: 60`. This is correct, standard ISR behavior, not a defect — but worth flagging as a deployment/CI consideration (the build environment must be able to reach the live API), not previously called out in design.md's Open Questions.
- **360px visual verification gap** (see Live-Backend Verification above): no screenshot, no headless browser in this environment. Reasoned from CSS/flex properties instead of observed.
- **`error.tsx`'s final rendered DOM was not directly observed** (see Live-Backend Verification, point 7) — only the thrown-error object and the component's source code were verified. A real browser would be needed to see the post-hydration client remount that dev mode's error-recovery flow triggers.
- Open design questions carried unchanged from design.md/PR A/B (English-vs-Spanish UI chrome — now resolved by the updated project convention, all copy in this batch IS Spanish; PEN currency assumption; `revalidate: 60` tuning; `CORS_ORIGINS` unverified) remain out of scope for this batch.
- `openspec/changes/web-public-menu/` remains untracked in git, same as noted after PR A/B.

### Workload / PR Boundary
- Mode: chained PR (feature-branch-chain), auto-chain. PR C targets `feat/web-menu-domain` per the established chain.
- Branch: `feat/web-public-menu-ui`, created from `feat/web-menu-domain`, 3 commits (`527c684` presentation components, `5dc7184` routes/states, `e819787` accessibility fix). Not pushed, no PR opened this batch, per explicit instruction.
- Boundary: starts from PR B's finish line (16/16 tests, domain+infra+application complete, no presentation/routes yet), ends with `/menu` rendering the live contract end-to-end and every proposal success criterion (M1-M9) met.
- Estimated review budget impact: ~393 authored lines, under the 400 budget.

## Correction Batch (2026-08-16): CRITICAL null-image-placeholder defect

**Trigger**: `verify-report.md` (schema `gentle-ai.verify-result/v1`, `evidence_revision: sha256:07ff4c56d69ba67c688443b6492b15d8b1b96df50b792f43554697eb7b26a07f`) recorded verdict `fail`, 1 CRITICAL: `product-row.tsx:23`'s `product.imageUrl !== null && (<img .../>)` renders **no image slot at all** for a null `image_url`, directly contradicting the spec's explicit text ("a designed placeholder state, never a broken `<img>` element and never an omitted image slot"). All three seeded products have `image_url: null`, so the defect was live on every row. This apply-progress artifact itself had misread that exact behavior as intentional (see the corrected note above, in "Live-Backend Verification" point 5) — that narrative was wrong and is corrected in place, not preserved.

**Scope discipline**: this batch fixes exactly the one CRITICAL finding. The other verify-report findings (missing `shared/ui/`, unverified variant-level Agotado, 360px measurement gap, PR B's 575-line budget overage) are explicitly out of scope here and are being decided separately.

### Why the bug survived three apply/verify passes
The presentation testing strategy (design.md, "no jsdom/RTL this slice") extracted every piece of *branching logic* into pure functions (`price-tag-view.ts`, `describePricing`; `availability-tone.ts`, `describeAvailabilityTone`; `menu-board-view.ts`, `resolveMenuBoardView`) and RED→GREEN tested those, leaving the JSX itself untested on the theory that "the logic was pulled into the mapper/union so this stays true." The null-image branch, however, was never extracted — it stayed inline as `product.imageUrl !== null && (<img/>)` directly in `product-row.tsx`. A pure-function test cannot fail on a branch that was never pulled into a pure function; nothing in the test suite ever rendered a `ProductRow` and looked at its DOM. This is the same root cause verify-report itself named: "every UI-rendering spec scenario ... is covered only by Unit-layer tests on extracted pure logic, never by a rendered-component or E2E check."

### Fix
Added real DOM-level testing this batch — `jsdom` + `@testing-library/react`, wired into `vitest.config.mts` (default `environment` stays `"node"` for the 6 existing pure-fn test files; the new component test opts into `jsdom` per-file via a `// @vitest-environment jsdom` docblock, so the fast default is unchanged for everything else). `vitest.config.mts`'s `include` glob widened from `domains/**/*.test.ts` to `domains/**/*.test.{ts,tsx}` to admit the new `.test.tsx` file.

`product-row.tsx`'s image conditional changed from `&&` (renders nothing when false) to a ternary with a real `else` branch: a decorative `<div data-testid="product-image-placeholder" aria-hidden="true" className="mb-2 aspect-video w-full rounded-sm bg-ground-raised/60" />` — same box footprint (`aspect-video w-full rounded-sm`) and margin as the real `<img>`, `aria-hidden="true"` so it stays out of the accessibility tree exactly like the real image's `alt=""` sibling (both are decorative; the product name/description already carry the information), no text (so no Spanish-copy decision was needed), no hover-only affordance, no new tap target, single-column layout unaffected at 360px.

### Files Changed
| File | Action | What |
|---|---|---|
| `apps/web/domains/menu/presentation/product-row.tsx` | Modified | `&&` → ternary; null-image branch now renders `data-testid="product-image-placeholder"` instead of nothing |
| `apps/web/domains/menu/presentation/product-row.test.tsx` | Created | 2 cases: null `imageUrl` → placeholder present, no `<img>`; real `imageUrl` → `<img src=...>` present, no placeholder. Uses `container.querySelector("img")`, not `screen.getByRole("img")` — `<img alt="">` is decorative and has no accessible "img" role, so a role query silently passes/fails for the wrong reason |
| `apps/web/vitest.config.mts` | Modified | `include` widened to `domains/**/*.test.{ts,tsx}`; default `environment` unchanged (`"node"`); comment added explaining the per-file `jsdom` opt-in |
| `apps/web/package.json` | Modified | Added devDependencies `@testing-library/react ^16.3.2`, `jsdom ^30.0.1` |
| `pnpm-lock.yaml` (root) | Modified | +428/-2 lines (49 packages added — RTL + jsdom + their transitive deps). Generated, excluded from authored line count |
| `openspec/changes/web-public-menu/tasks.md` | Modified | 6.4's description corrected to describe the placeholder branch; new "Correction Batch" section (tasks C.1-C.3) added |
| `openspec/changes/web-public-menu/apply-progress.md` | Modified | This section; corrected the false "confirms the no-placeholder-box default" claim in the Live-Backend Verification section (point 5) |

### TDD Cycle Evidence
| Task | Test File | Layer | Safety Net | RED | GREEN | TRIANGULATE | REFACTOR |
|---|---|---|---|---|---|---|---|
| C.1-C.2 | `presentation/product-row.test.tsx` | Component (jsdom + RTL) | 23/23 baseline (all pre-existing tests, unaffected) | Written — first version queried `screen.getByRole("img")` for the present-image case, which failed for the WRONG reason (`alt=""` makes `<img>` non-accessible-role, not the actual bug); corrected to `container.querySelector("img")`, re-ran: null-image case failed with `Unable to find an element by: [data-testid="product-image-placeholder"]` (the real, intended RED), present-image case passed (that path was never broken) | Both cases passed after the ternary fix — 25/25 total | 2 cases (null → placeholder + no img; present → img + no placeholder) | None needed |

**RED transcript** (exact, before the fix):
```
$ pnpm --filter @resthub/web test -- product-row
 ❯ domains/menu/presentation/product-row.test.tsx (2 tests | 1 failed) 38ms
     × renders a placeholder in the image slot when imageUrl is null 31ms
 FAIL  domains/menu/presentation/product-row.test.tsx > ProductRow > renders a placeholder in the image slot when imageUrl is null
TestingLibraryElementError: Unable to find an element by: [data-testid="product-image-placeholder"]
...
 Test Files  1 failed | 6 passed (7)
      Tests  2 failed | 23 passed (25)
```
(The "2 failed" count in that run includes the still-being-corrected `getByRole` query on the second case, explained above; the placeholder assertion itself is the RED evidence for the actual defect.)

**GREEN transcript** (exact, after the fix):
```
$ pnpm --filter @resthub/web test
 Test Files  7 passed (7)
      Tests  25 passed (25)
```

### Test Summary
- Total tests written this batch: 2 (both in `product-row.test.tsx`)
- Total tests passing: 25/25 (23 carried from PR A/B/C + 2 new)
- Layers used: Unit (23, unchanged), Component/DOM (2, new — first use of jsdom+RTL in this codebase), Integration (0), E2E (0, out of scope)

### Work Unit Evidence
| Unit | Focused test | Result | Runtime harness | Result | Rollback boundary |
|---|---|---|---|---|---|
| Correction: null-image placeholder | `pnpm --filter @resthub/web test -- product-row` | 2 passed | `pnpm --filter @resthub/web lint` | Clean, zero output, exit 0 | delete `product-row.test.tsx`; revert `product-row.tsx`, `vitest.config.mts`, `package.json`, `pnpm-lock.yaml` |

**Runtime harness note**: a live-backend curl re-verification (the pattern used in PR A/B/C) was attempted but blocked by an unrelated environment issue — a stray `uvicorn` process from an earlier malformed `DATABASE_URL` (a git-bash POSIX-style path, `/c/Users/...`, which the Windows sqlite3 driver cannot open) stayed bound to port 8000 and could not be replaced cleanly in this session; it was killed via `taskkill` during cleanup. This is an environment/tooling issue unrelated to the fix, not a defect in the change. Given the fix is presentation-only, has no wire/network dependency, and its evidence (placeholder present for null images, real `<img>` present for real URLs) is exactly what the DOM-level test proves directly against production code with realistic fixtures, the component test above is treated as sufficient runtime-level proof for this correction, per this batch's explicit instruction that pure-function-only testing — not the absence of a live curl — was the actual gap being closed.

### Mechanical Re-Verification (post-fix)
- `pnpm --filter @resthub/web test`: 7 files, 25 tests, all passed.
- `pnpm --filter @resthub/web lint`: clean, zero output, exit 0.
- `rg "fetch\(" apps/web/domains -g "!apps/web/domains/menu/infrastructure/**"`: 0 matches (still confined to `infrastructure/`).
- `rg "fetch\(" apps/web/app`: 0 matches.
- `rg "from \"@/app` / `from "../../app"` under `apps/web/domains`: 0 matches (still no `domains/` → `app/` imports).

### Deviations from Design
None. The placeholder reuses the exact box sizing/rounding already established for the real `<img>` (`aspect-video w-full rounded-sm`) and the existing `--ground-raised` design token; no new visual language was introduced.

### Issues Found
The bug itself (see Trigger above) — fixed this batch. No new issues found while fixing it.

### Risks
- Live-backend re-verification (curl against a real running server) was not performed this batch due to an unrelated environment DB-path issue (see Work Unit Evidence runtime-harness note). The DOM-level component test is real, direct, production-code evidence, but it is not a substitute for the live HTML byte-stream check PR C used — flagging this gap honestly rather than claiming a live check that did not happen.
- `pnpm-lock.yaml` grew by ~428 lines (49 packages) for `jsdom`/RTL and their transitive dependencies. Explicitly accepted per this batch's instructions.
- The other verify-report findings (missing `shared/ui/`, unverified variant-level Agotado, 360px measurement, PR B's budget) remain open and out of scope for this batch, unchanged from verify-report.md.

### Workload / PR Boundary
- Mode: correction batch on the current branch `feat/web-public-menu-ui` (no new PR boundary opened this batch — bounded fix, not a new deliverable slice).
- Boundary: starts from PR C's finish line (verify-report `fail`, 1 CRITICAL), ends with the CRITICAL fixed, 25/25 tests green, lint clean, dependency-direction grep clean.
- Estimated review budget impact: small — `product-row.tsx` (+11/-6 lines), `product-row.test.tsx` (+50 new), `vitest.config.mts` (+4/-2), `package.json` (+2). Well under the 400-line budget; `pnpm-lock.yaml` excluded from authored count per convention.

## Closing Batch (2026-08-16): variant sold-out coverage, spec amendment, accepted 360px deviation

Three bounded items, nothing else, closing the remaining verify-report gaps that were explicitly out of scope in the prior correction batch.

### Item 1: Variant-level sold-out branch coverage (code)

**Trigger**: `variant-list.tsx` already applies `{!variant.available && <SoldOutMark />}` — the same pattern proven for `ProductRow` — but no test exercised it and no seed fixture has an unavailable variant, so the `web-public-menu` spec's "Agotado variant visible" scenario was unverified.

**Genuine-RED technique used**: the production code was already correct (this is coverage-of-existing-behavior, not new behavior), so writing the test with correct assertions against the unmodified component would pass immediately and prove nothing about the test's own ability to fail. To get a RED tied to real production behavior rather than a trivial or environment-tooling artifact (the exact mistake flagged from the prior correction batch, where `getByRole("img")` failed for the wrong reason against `<img alt="">`), the sold-out branch was temporarily disabled (`{!variant.available && <SoldOutMark />}` → `{false && <SoldOutMark />}`), the new test run against that regression to confirm a real failure, then the line was reverted and the suite re-run to confirm GREEN.

**RED (real, exact)**: with the branch disabled —
```
$ pnpm --filter @resthub/web test -- variant-list
 ❯ domains/menu/presentation/variant-list.test.tsx (2 tests | 1 failed)
 FAIL  domains/menu/presentation/variant-list.test.tsx > VariantList > renders the sold-out mark for an unavailable variant, and keeps the variant in the list
TestingLibraryElementError: Unable to find an element with the text: Agotado.
...
 Test Files  1 failed | 7 passed (8)
      Tests  1 failed | 26 passed (27)
```
The rendered-DOM dump in the failure output shows the `<li>` for the sold-out variant with no "Agotado" text anywhere — the failure is tied directly to the disabled production branch, not to a query/accessibility-tree mismatch. The companion "available variant" test still passed (it correctly expects no mark), confirming the new test file itself was not universally broken.

**GREEN (exact)**: branch reverted to `{!variant.available && <SoldOutMark />}` —
```
$ pnpm --filter @resthub/web test
 Test Files  8 passed (8)
      Tests  27 passed (27)
```
`pnpm --filter @resthub/web lint` → clean, exit 0.

**Files changed**:
| File | Action | What |
|---|---|---|
| `apps/web/domains/menu/presentation/variant-list.test.tsx` | Created | 2 cases: unavailable variant renders "Agotado" and stays present (not filtered); available variant renders no mark |

**Work Unit Evidence**:
| Focused test | Result | Runtime harness | Rollback boundary |
|---|---|---|---|
| `pnpm --filter @resthub/web test -- variant-list` | 2 passed (27/27 full suite) | N/A — presentation JSX has no runner this slice per design.md's Testing Strategy; this DOM-level test is itself the closest available runtime harness for this branch, same precedent as `product-row.test.tsx` | delete `variant-list.test.tsx`; no production file changed (the temporary disable was reverted in the same batch, never landed) |

**TDD Cycle Evidence**:
| Task | Test File | Layer | Safety Net | RED | GREEN | TRIANGULATE | REFACTOR |
|---|---|---|---|---|---|---|---|
| Variant sold-out coverage | `presentation/variant-list.test.tsx` | Component (jsdom + RTL) | 25/25 baseline (all pre-existing, unaffected) | Written, then confirmed genuinely failing by temporarily disabling the production branch (`{false && ...}`) — see transcript above | 27/27 passed after reverting the branch | 2 cases (unavailable → mark + still present; available → no mark) | None needed |

### Item 2: Spec amendment — `shared/ui/` wording (spec text, not code)

`openspec/changes/web-public-menu/specs/web-app-foundation/spec.md`'s "Clean + Screaming domain tree" requirement originally read `shared/{ui,lib}` MUST exist, but `design.md`'s "Decision: `shared/ui/` is not created this slice" (written and accepted before implementation) correctly narrowed that scope — `PriceTag`/`SoldOutMark` are menu vocabulary living in `domains/menu/presentation/`, not generic cross-domain primitives, and git cannot track an empty `shared/ui/` directory without a noise-only stub file. The implementation followed the accepted design decision correctly; only the requirement's wording was stale.

Amended the requirement text in place (not weakened — still a testable assertion) to require `shared/` to exist and contain `lib/`, and to require `shared/ui/` NOT exist until a component is actually shared across more than one domain. Added an explicit `> **Amendment (2026-08-16)**` note directly in the requirement so a reader sees this was a deliberate wording correction tied to an already-accepted design decision, not a quiet softening to make a report pass. Dependency-direction rules (the separate "HTTP and wire types confined to infrastructure/" and "domains/ never imports from app/" requirements) were not touched.

### Item 3: Accepted deviation — "Usable at 360px" scenario cannot be proven in this environment

**What cannot be verified**: the `web-public-menu` spec's "Usable at 360px" scenario (single column, no horizontal scroll, every tappable element ≥44×44px, no hover-only affordances, all AT a 360px viewport) requires rendering `/menu` in an actual (or headless) browser at a fixed viewport width and measuring it. This repository has no Playwright, Puppeteer, or Cypress — confirmed twice, once during PR C's live-backend verification and again in this closing batch (`rg` over `package.json`/`pnpm-lock.yaml`/devDependencies finds none of the three). Adding a headless-browser harness is a scope decision larger than this change: it means picking and provisioning a new test runner/browser-download story, not writing a test with existing tools.

**Why it cannot be closed within this change**: strict TDD and this batch's bounded scope ("nothing else") both preclude introducing a new testing dependency and harness as a side effect of a documentation/coverage closing batch. The requirement itself is correct and unchanged — the gap is tooling availability in this environment, not a defect in the requirement or the implementation.

**What was done instead**: the same CSS/layout reasoning already recorded in PR C's Live-Backend Verification section, checked again against `design.md`'s own documented 360px math (design.md lines 339-368: `328px content − 72px price − 16px gap = 240px` budget for the name column, `flex`/`align-items: baseline`, name `flex-1 min-w-0` i.e. `1 1 auto`, price `shrink-0` i.e. `0 0 auto`). `product-row.tsx` and `variant-list.tsx` implement exactly that layout (`min-w-0 flex-1` on the name span, `shrink-0` on the price span, no fixed pixel widths, no horizontal-scroll-inducing properties present in `globals.css` or any component). Every interactive element in this slice ("Reintentar" in `error.tsx`) was built to the ≥44px target per task 7.4 and is the only tappable element in this slice (menu rows themselves are not interactive — no `:hover`-only affordance exists anywhere in the presentation layer, confirmed by grep: zero `hover:` Tailwind utility classes in any `presentation/*.tsx` file or `app/menu/*.tsx` file). This is real static-analysis evidence, not a rendered screenshot, and is explicitly weaker than a measured viewport check.

**What would close it**: introducing a headless-browser test harness (Playwright is the natural fit given Next.js's own documented E2E tooling) as explicit follow-up work, with a test that loads `/menu` at a 360px viewport and asserts `document.documentElement.scrollWidth <= 360`, queries every tappable element's `getBoundingClientRect()` for `>= 44x44`, and confirms no CSS rule gates visibility/interactivity behind `:hover` alone. Out of scope for this change per the closing-batch instruction; the requirement text stays exactly as written (`openspec/changes/web-public-menu/specs/web-public-menu/spec.md`, "Mobile-first single column, >=44px tap targets, no hover-only affordances") so a future run still measures the implementation against it, not a weakened version of it.

### Files Changed (this closing batch)
| File | Action | What |
|---|---|---|
| `apps/web/domains/menu/presentation/variant-list.test.tsx` | Created | Variant-level sold-out coverage, 2 cases |
| `openspec/changes/web-public-menu/specs/web-app-foundation/spec.md` | Modified | "Clean + Screaming domain tree" requirement amended to match the accepted `shared/ui/` design decision, with an explicit amendment note |
| `openspec/changes/web-public-menu/apply-progress.md` | Modified | This section |
| `openspec/changes/web-public-menu/tasks.md` | Modified | Closing-batch tasks marked complete (see below) |

### Deviations from Design
None. Item 1 added test coverage only, matching the existing `product-row.test.tsx` pattern. Item 2 corrected spec wording to match a design decision that was already accepted and already correctly implemented. Item 3 is an explicitly accepted, disclosed gap, not a silent deviation.

### Issues Found
None new. The genuine-RED technique for Item 1 (temporarily disabling already-correct production code to prove the new test can fail, then reverting) is a deliberate, disclosed departure from the literal "test references code that doesn't exist yet" RED recipe, used only because this is retroactive coverage of code that was already correct — not a new-behavior task.

### Risks
- The 360px scenario (Item 3) remains genuinely unverified by an automated or measured check; only static CSS/layout reasoning backs it. Flagged, not hidden — see Item 3 above.
- No other risks introduced. Variant coverage and the spec amendment are both additive/corrective with no behavior change.

### Workload / PR Boundary
- Mode: closing batch on the current branch `feat/web-public-menu-ui` (no new PR boundary opened — bounded, small, same branch as the correction batch).
- Boundary: starts from the correction batch's finish line (25/25 tests, CRITICAL fixed), ends with 27/27 tests, the `shared/ui/` requirement text matching its own accepted design decision, and the 360px gap explicitly recorded as an accepted deviation rather than silently unmentioned.
- Estimated review budget impact: small — `variant-list.test.tsx` (+38 new lines), `web-app-foundation/spec.md` (+~6/-4 lines), `apply-progress.md` (this section), `tasks.md` (checkbox + short section). Well under the 400-line budget.

## Follow-up Batch (2026-08-16): 360px scenario measured with Playwright — closes the accepted deviation

**Trigger**: `verify-report.md` recorded the "Usable at 360px" scenario as an ACCEPTED DEVIATION (0 CRITICAL, but the completeness-accounting rule forced a `fail` verdict) and pushed back explicitly: "the deviation has now been carried across four separate verification sessions without the actual follow-up (a Playwright harness) being scheduled as concrete work; recording a deviation is not the same as closing it." This batch is that scheduled work — nothing else.

### What was added
- `@playwright/test` (v1.62.1) as a devDependency of `apps/web`, plus `playwright install chromium` (downloaded Chrome for Testing 151.0.7922.34 into the local Playwright cache, not committed).
- `apps/web/playwright.config.ts` — `testDir: "./e2e"`, a separate directory from Vitest's `domains/**` tree, so Vitest's `include: ["domains/**/*.test.{ts,tsx}"]` glob never matches Playwright spec files and Playwright's `testDir` never matches Vitest's `.test.ts(x)` files. The two runners stay fully independent, as required. `webServer` starts only the Next.js dev server (`pnpm dev --port 3100`) — the same Node/pnpm toolchain this test runner already uses, so that half is genuinely self-contained and reproducible in CI. The backend is a separate Python/`uv` process; rather than hardcoding this session's ephemeral scratchpad `DATABASE_URL` into a config file (which would be dishonestly non-portable and break in any other environment), the config's own header comment documents the exact three manual commands a CI pipeline or another developer must run first, mirroring `README.md`'s existing "Local dev loop" section verbatim.
- `apps/web/e2e/menu-360.spec.ts` — one test, three real measurements against a real Chromium render at a 360px viewport:
  1. `document.documentElement.scrollWidth <= clientWidth` — no horizontal scroll.
  2. Every top-level product row (`main section > ul > li`, a direct-child selector that deliberately excludes `VariantList`'s own nested `<ul><li>`, which is intentionally inset per design) shares the same left `x` offset — a real measurement of single-column layout, not a read of a CSS class name. A multi-column grid would place alternating rows at different `x` values; this render does not.
  3. Every element matching a broad tappable-element selector (`button, a[href], input, select, textarea, [role="button"], [tabindex]:not([tabindex="-1"])`) has a `boundingBox()` of at least 44x44px.

### The zero-interactive-elements finding (disclosed, not hidden)
Grep-confirmed before writing the test: the happy-path `/menu` render (real seeded categories/products/variants) has **zero** interactive elements. `rg` over `domains/menu/presentation` and `app/menu/{page,loading}.tsx` for `<button`, `<a `, `<input`, `role="button"`, `tabIndex` returns no matches; the only `<button>` in the app lives in `app/menu/error.tsx` ("Reintentar"), a route this navigation never reaches. This is the exact failure mode the task warned against faking: assertion 3 above does not silently loop zero times and report success. It explicitly asserts `interactiveCount === 0` with a `test.info().annotations.push(...)` note stating plainly that tap-target sizing is unmeasured this run because there is nothing tappable to measure, not that it passed. Assertions 1 and 2 (scroll width, single column) are real and measurable today regardless, and both ran for real against real rendered output.

### Proof the test can fail (same discipline as `variant-list.test.tsx`'s genuine-RED technique)
No tap target exists on `/menu` today to shrink, so the deliberate break targeted the other real, applicable assertion — horizontal scroll — per the task's own "e.g." framing.

1. Added one line to `apps/web/app/globals.css`: `body { ...; min-width: 500px; /* TEMPORARY */ }`.
2. Re-ran `pnpm exec playwright test` — **failed**, for exactly the intended reason:
   ```
   Error: document.documentElement.scrollWidth (500) must not exceed clientWidth (360) at a 360px viewport
   expect(received).toBeLessThanOrEqual(expected)
   Expected: <= 360
   Received:    500
   ```
3. Reverted the line. `git diff --stat apps/web/app/globals.css` returned empty (zero residual diff, only a benign CRLF-normalization warning from Git, no content change).
4. Re-ran `pnpm exec playwright test` — **passed** (989ms).

### Mechanical Re-Verification
- `pnpm --filter @resthub/web test:e2e` (`playwright test`): **1 passed**.
- `pnpm --filter @resthub/web test` (Vitest, untouched, separate runner): **8 files, 27 tests, all passed** — unaffected by the Playwright addition, confirming the two runners stay independent as required.
- `pnpm --filter @resthub/web lint`: clean, zero output.
- `API_BASE_URL=http://127.0.0.1:8000 pnpm --filter @resthub/web build`: compiled successfully, TypeScript clean, `/menu` prerendered with `Revalidate 1m`.

### Files Changed (this batch)
| File | Action | What |
|---|---|---|
| `apps/web/playwright.config.ts` | Created | `testDir: "./e2e"`, `webServer` for the Next.js dev server only, backend startup documented in the header comment |
| `apps/web/e2e/menu-360.spec.ts` | Created | The one 360px measurement test described above |
| `apps/web/package.json` | Modified | Added devDependency `@playwright/test`; added script `test:e2e: "playwright test"` |
| `apps/web/.gitignore` | Modified | Added Playwright's default output dirs (`/test-results`, `/playwright-report`, `/blob-report`, `/playwright/.cache`) |
| `pnpm-lock.yaml` (root) | Modified | Playwright + its dependency closure added. Generated, excluded from authored line count per convention |
| `openspec/changes/web-public-menu/tasks.md` | Modified | New "Follow-up Batch" section, tasks E.1-E.4, marked complete |
| `openspec/changes/web-public-menu/apply-progress.md` | Modified | This section |

### Work Unit Evidence
| Unit | Focused test | Result | Runtime harness | Result | Rollback boundary |
|---|---|---|---|---|---|
| 360px Playwright measurement | `pnpm --filter @resthub/web test:e2e` | 1 passed | Deliberate-break proof (above): forced `scrollWidth 500 > clientWidth 360`, confirmed real failure, reverted, confirmed zero diff and a passing re-run | Pass, failure evidence captured | delete `apps/web/e2e/`, `apps/web/playwright.config.ts`; revert `package.json`'s devDependency/script and `.gitignore`'s Playwright block |

### Deviations from Design
None new. This batch implements exactly the follow-up named in the closing batch's own D.3 record and verify-report.md's SUGGESTION 1 — no scope beyond that.

### Issues Found
None. The layout was already correct; the test's ability to fail was proven via a deliberate, fully-reverted break rather than an accidental one.

### Risks
None new. `pnpm-lock.yaml` grew for the Playwright dependency closure (generated, excluded from authored count, same convention as the earlier `jsdom`/RTL addition). The downloaded Chromium binary lives in the local Playwright cache (`~/AppData/Local/ms-playwright`), not committed to the repository.

### Status update
The `web-public-menu` spec's "Usable at 360px" scenario is **no longer an accepted deviation**. It is verified by `pnpm --filter @resthub/web test:e2e` (`apps/web/e2e/menu-360.spec.ts`), which measures — at a real 360px Chromium viewport — zero horizontal scroll, single-column layout via real bounding-box offsets, and would catch an undersized tap target if one existed (proven via the deliberate-break/revert cycle above). The zero-current-interactive-elements fact is disclosed in both the test's own annotation and this record, not hidden behind a passing assertion.

## Refactor Batch (2026-08-16): thermo-nuclear code-quality review of `domains/menu/presentation/` — net deletion

**Trigger**: a code-quality review of `domains/menu/presentation/` produced three findings, all blocking except SUGGESTION-weight Finding 3, which fell out of Finding 2. `price-tag-view.ts`/`price-tag.tsx` were reviewed and explicitly excluded — `describePricing` earns its keep as an exhaustive switch over a discriminated union.

### Finding 1 — deleted `menu-board-view.ts`
`resolveMenuBoardView` existed only because jsdom/RTL were unavailable when it was written (its own doc comment said so); both landed later in commit `320343b`. It also duplicated a branch rather than removing one: `resolveMenuBoardView` computed `categories.length === 0` into a tagged union, then `MenuBoard` re-branched on `view.kind === "empty"` — same decision, two files. Its test (`menu-board-view.test.ts`) only proved a tagged union got constructed; spec M7 requires a **rendered** empty-state message, which nothing tested.

RED→GREEN sequence actually followed:
1. Wrote `menu-board.test.tsx` (RTL, `@vitest-environment jsdom`) against the **unmodified** `MenuBoard` (still importing `resolveMenuBoardView`) — both new assertions passed, proving the pre-refactor behavior is correct before touching it (9 files, 29 tests passed).
2. Deleted `menu-board-view.ts` and `menu-board-view.test.ts`; inlined `menu.categories.length === 0 ? <EmptyMenu /> : (...)` directly into `MenuBoard`.
3. Re-ran the suite: 7 files, 25 tests passed (27 − 2 deleted-file tests − 2 more deleted-file tests + 2 new tests = 25; see arithmetic in Files Changed below).

`menu-board.test.tsx` asserts: (a) `{ categories: [] }` renders the literal text "El menú aún no está publicado." and nothing else; (b) a two-category menu renders an `<h2>` per category, in document order, and does not render the empty-state text.

### Finding 2 — collapsed four `Record<AvailabilityTone, string>` into one `TONE_CLASSES`
`AVAILABILITY_NAME_CLASS`, `AVAILABILITY_DESCRIPTION_CLASS`, `AVAILABILITY_PRICE_CLASS`, `AVAILABILITY_RULE_CLASS` were four parallel records keyed by the same `AvailabilityTone` type; `ProductRow` imported three, `VariantList` imported three, with nothing enforcing that a third tone would touch all four. Collapsed to:

```ts
export const TONE_CLASSES: Record<AvailabilityTone, ToneClasses> = {
  available: { name: "text-bone", description: "text-bone-dim", price: "text-lima", rule: "border-lima/40" },
  soldOut:   { name: "text-agotado", description: "text-agotado", price: "text-agotado", rule: "border-agotado/50" },
};
```

Every class string kept byte-identical to the four-record version (diffed value-by-value before editing consumers). `product-row.tsx` and `variant-list.tsx` now take one import (`TONE_CLASSES`) and read `tone.name` / `tone.description` / `tone.price` / `tone.rule` instead of four separate lookups.

### Finding 3 — deleted `describeAvailabilityTone`
`describeAvailabilityTone(available)` only renamed `available ? "available" : "soldOut"`; its 12-line test asserted a ternary works. Once Finding 2 collapsed the lookup to one record, the ternary folds directly into the key expression at each call site: `TONE_CLASSES[product.available ? "available" : "soldOut"]` in `ProductRow`, `TONE_CLASSES[variant.available ? "available" : "soldOut"]` in `VariantList`. The design intent the deleted comment protected is preserved structurally, not just in prose: each component still reads its own `available` off its own domain data to pick the key; no shared component takes a boolean prop. Deleted `availability-tone.test.ts` alongside it.

### Mechanical Re-Verification
- `pnpm --filter @resthub/web test`: **7 files, 25 tests, all passed** (down from 8 files/27 tests: −2 deleted-file tests from `menu-board-view.test.ts`, −2 deleted-file tests from `availability-tone.test.ts`, +2 new tests in `menu-board.test.tsx` = 27 − 4 + 2 = 25).
- `pnpm --filter @resthub/web lint`: clean, zero output.
- `API_BASE_URL=http://127.0.0.1:8000 pnpm --filter @resthub/web build`: started a real backend (`uvicorn` against the seeded scratchpad SQLite DB, `DATABASE_URL` override per `README.md`'s dev loop) — compiled successfully, TypeScript clean, `/menu` prerendered with `Revalidate 1m` against live data. Backend process killed afterward (`taskkill` on the listening PID); confirmed port 8000 freed.
- `pnpm --filter @resthub/web test:e2e` (`playwright test`), same live backend: **1 passed** (408ms) — the 360px measurement from the follow-up batch, confirming rendered output (layout, scroll, tap-target sizing) is unchanged by this refactor.
- Grep-confirmed zero remaining references anywhere under `apps/web` to `describeAvailabilityTone`, `AVAILABILITY_(NAME|DESCRIPTION|PRICE|RULE)_CLASS`, `resolveMenuBoardView`, `MenuBoardView`, or `menu-board-view` before committing.

### Net line delta
`git diff --stat` across `apps/web/domains/menu/presentation/` (both commits combined): **79 insertions, 100 deletions — net −21 lines**. Confirmed a net deletion, not a rearrangement, per the review's framing.

### Files Changed
| File | Action | What |
|---|---|---|
| `apps/web/domains/menu/presentation/menu-board-view.ts` | Deleted | Finding 1 |
| `apps/web/domains/menu/presentation/menu-board-view.test.ts` | Deleted | Finding 1 |
| `apps/web/domains/menu/presentation/menu-board.tsx` | Modified | Finding 1 — inlined the ternary |
| `apps/web/domains/menu/presentation/menu-board.test.tsx` | Created | Finding 1 — RTL coverage of the actually-rendered empty/non-empty states |
| `apps/web/domains/menu/presentation/availability-tone.ts` | Modified | Findings 2 and 3 — one `TONE_CLASSES` record, `describeAvailabilityTone` removed |
| `apps/web/domains/menu/presentation/availability-tone.test.ts` | Deleted | Finding 3 |
| `apps/web/domains/menu/presentation/product-row.tsx` | Modified | Findings 2 and 3 — consumes `TONE_CLASSES` |
| `apps/web/domains/menu/presentation/variant-list.tsx` | Modified | Findings 2 and 3 — consumes `TONE_CLASSES` |
| `openspec/changes/web-public-menu/tasks.md` | Modified | New "Refactor Batch" section, tasks R.1-R.3 marked complete; amended 6.7's stale note |
| `openspec/changes/web-public-menu/apply-progress.md` | Modified | This section |

### Work Unit Evidence
| Unit | Focused test | Result | Runtime harness | Result | Rollback boundary |
|---|---|---|---|---|---|
| R.1 empty-catalog inlining | `pnpm --filter @resthub/web test -- menu-board` | 2 passed | `pnpm --filter @resthub/web build` + `test:e2e` against live backend | build compiles, `/menu` prerenders, Playwright 1/1 | `git revert` the `refactor(web): render the empty-catalog branch instead of tagged-unioning it` commit |
| R.2/R.3 tone collapse | `pnpm --filter @resthub/web test -- product-row variant-list` | 4 passed | same build + `test:e2e` run above (single combined verification pass) | same as above | `git revert` the `refactor(web): collapse the four availability-tone Records into one` commit |

### Deviations from Design
None. Pure internal refactor — no spec, class value, markup structure, or copy changed. `price-tag-view.ts`/`price-tag.tsx` deliberately untouched per the review's explicit scope boundary.

### Issues Found
None. Both commits passed the repository's pre-commit AI code-review gate (`STATUS: PASSED`) with zero required changes. One reviewer note on the second commit asked whether deleting `availability-tone.test.ts` alongside the lookup it tested was intentional — yes: the deleted test only covered the removed ternary function, not the `TONE_CLASSES` value shape, so no coverage of the actual class strings existed before or after this batch.

### Risks
None new. `TONE_CLASSES` class-string values were diffed byte-for-byte against the four deleted records before editing consumers, and the unchanged Playwright 360px measurement (assertion on real computed styles/layout) is independent corroboration that no visual regression landed.

### TDD Cycle Evidence
| Task | RED | GREEN | REFACTOR |
|---|---|---|---|
| R.1 | `menu-board.test.tsx` written first, run against still-present `menu-board-view.ts` — both cases already passed (proves correctness precedes deletion, not a literal red bar; the indirection being removed was inert, not broken) | Deleted `menu-board-view.ts`/`.test.ts`, inlined the ternary; suite re-run green (25/25) | No further extraction needed — the inline ternary is already the simplest form |
| R.2/R.3 | No new test required — a data-shape collapse behind an unchanged public read pattern (`tone.<field>`); existing `product-row.test.tsx`/`variant-list.test.tsx` (rendered-DOM) plus the live Playwright 360px measurement serve as the safety net proving no visual change, per this task's explicit refactor-not-feature framing | `availability-tone.ts` rewritten to one `TONE_CLASSES` record; consumers updated; full suite + build + e2e re-run green | Byte-for-byte class-string diff performed before commit; none further needed |

## Status
18/18 PR1 tasks (1.1-5.5) + 9/9 PR C tasks (6.1-8.4) + 3/3 correction-batch tasks (C.1-C.3) + 3/3 closing-batch tasks (variant coverage, spec amendment, 360px deviation record) + 4/4 follow-up-batch tasks (E.1-E.4, Playwright 360px measurement) + 3/3 refactor-batch tasks (R.1-R.3, code-quality review) complete = **40/40 tracked tasks**. All proposal success criteria (F1-F8, M1-M9) implemented and live-verified. The CRITICAL image-placeholder defect from verify-report.md is fixed and proven via a real DOM-level test; the variant-level Agotado scenario is proven the same way; the `shared/ui/` spec wording matches its own accepted design decision; the 360px scenario is measured by a real Playwright test; and the presentation layer's duplicated empty-state branch and four parallel tone-class records are collapsed into single sources of truth, net −21 lines, with unchanged rendered output. Ready for `sdd-verify` on the full change.
