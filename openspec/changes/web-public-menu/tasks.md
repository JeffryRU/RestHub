# Tasks: Public Menu Web App (web-public-menu)

## Branches

Tracker (draft, no-merge, base `develop`): `feature/web-public-menu`
PR #1 (base = tracker): `feat/web-app-foundation`
PR #2 (base = PR #1 branch): `feat/web-public-menu-ui`

## Contested Points — Positions

1. **~175 generated `create-next-app` lines.** I concur they're excludable from the authored count under §E *only if* isolated into their own labeled commit citing the recorded invocation (task 1.6) — that is what makes them reproducible-from-command rather than an unverifiable claim. If a reviewer still counts them, PR #1 becomes ~546 lines (High) and needs a further cut or `size:exception` — flag this explicitly in PR #1's body; do not silently resolve it.
2. **`unpriced` third arm.** Covered: mapper test 5.2 asserts precedence (`variants > fixed > unpriced`), task 8.1 renders it as "Precio a consultar" — never blank/throw.

## UI copy (Spanish, per convention)
"Agotado" (sold out) · "Menú no disponible" (menu unavailable) · "Reintentar" (try again) ·
"El menú aún no está publicado" (empty catalog) · "Cargando menú" (sr-only loading) ·
"Precio a consultar" (unpriced).

## Review Workload Forecast

| Field | Value |
|---|---|
| Estimated changed lines | PR1 ~371 authored (~546 if scaffold counted) · PR2 ~335 authored |
| 400-line budget risk | Medium (PR1 High if scaffold commit is counted; PR2 Low) |
| Chained PRs recommended | Yes |
| Suggested split | PR1 `web-app-foundation` → PR2 `web-public-menu` |
| Delivery strategy | auto-chain |
| Chain strategy | feature-branch-chain |

Decision needed before apply: No
Chained PRs recommended: Yes
Chain strategy: feature-branch-chain
400-line budget risk: Medium

### Suggested Work Units

| Unit | Goal | PR | Focused test | Runtime harness | Rollback boundary |
|---|---|---|---|---|---|
| 1 | Workspace + scaffold + prune | 1 | N/A (config only) | `pnpm install` succeeds | delete `apps/web/`, root `package.json`, `pnpm-workspace.yaml` |
| 2 | Domain types + pricing (RED→GREEN) | 1 | `pnpm --filter @resthub/web test -- pricing` | N/A (pure fn) | delete `domain/` |
| 3 | Mapper + wire types (RED→GREEN) | 1 | `pnpm --filter @resthub/web test -- menu-mapper` | N/A (pure fn) | delete `infrastructure/menu-mapper.ts` |
| 4 | menu-api + env (RED→GREEN) | 1 | `pnpm --filter @resthub/web test -- menu-api` | `pnpm --filter @resthub/web dev`, hit backend | delete `infrastructure/menu-api.ts`, `shared/lib/env.ts` |
| 5 | Application + shell wiring | 1 | `pnpm --filter @resthub/web build` | dev server boots | delete `application/`, revert `app/layout.tsx` |
| 6 | Presentation components | 2 | N/A (no runner this slice, per design) | manual 360px render | delete `presentation/*.tsx` |
| 7 | Routes + states | 2 | N/A | manual: live backend at 360px | revert `app/page.tsx`, delete `app/menu/` |

## Phase 1: Workspace & Scaffold (PR1) [Req F1, F2, F8]

- [x] 1.1 Create root `package.json` — private, `packageManager: pnpm@<pinned>`, `engines.node >=24`, scripts `dev:web`/`build:web`/`lint:web`/`test:web` filtering `@resthub/web`. [F1]
- [x] 1.2 Create root `pnpm-workspace.yaml` — `packages: ["apps/web"]` (never `apps/*`). [F1]
- [x] 1.3 Update root `.gitignore` — add `node_modules/`, `.next/`, `.env*.local`. [F1] (already present before this change; no diff needed)
- [x] 1.4 Run `pnpm create next-app@latest apps/web --typescript --tailwind --eslint --app --no-src-dir --import-alias "@/*" --turbopack --use-pnpm --skip-install --yes`; then `pnpm install` from root. [F2]
- [x] 1.5 Delete generated: `apps/web/public/*.svg` (5), `apps/web/README.md`, `apps/web/app/page.tsx`. [F2] (also deleted the nested `apps/web/pnpm-workspace.yaml` create-next-app now generates; its `allowBuilds` entries were carried into the root workspace file — see Deviations)
- [x] 1.6 Commit untouched generated configs (`tsconfig.json`, `eslint.config.mjs`, `next.config.ts`, `postcss.config.mjs`, `apps/web/.gitignore`, `next-env.d.ts`, `apps/web/package.json`) alone, message citing the 1.4 invocation verbatim. [F2, contested-point-1 mitigation] (`next-env.d.ts` stays gitignored per the generator's own convention, so it was not committed; `AGENTS.md`/`CLAUDE.md` — new in this create-next-app version — were kept as generated, unmodified, in this same commit)
- [x] 1.7 Write `apps/web/README.md` — dev loop incl. SQLite `DATABASE_URL` override for `apps/api`, no Docker. [F8]
- [x] 1.8 Update `openspec/config.yaml` — `apps/web` planned → actual.

## Phase 2: Domain Tree & Config (PR1) [Req F3, F7]

- [x] 2.1 Create `apps/web/domains/menu/{domain,application,infrastructure,presentation}` and `apps/web/shared/lib` (no `shared/ui` this slice, per design). [F3] (`presentation/` has no files yet — PR2 scope — so git does not track the empty directory; created via the files placed under domain/application/infrastructure)
- [x] 2.2 Verify no `orders`/`kitchen`/`admin` folder under `domains/`. [F3]
- [x] 2.3 Create `apps/web/vitest.config.mts` — node env, `include: domains/**/*.test.ts` only. (`.mts` extension, not `.ts`, to silence Vite's CJS/ESM config warning; also carries the `@/*` resolve alias apps/web/tsconfig.json declares, since Vitest does not read tsconfig `paths` on its own)
- [x] 2.4 Create `apps/web/.env.example` listing `API_BASE_URL`. [F7]
- [x] 2.5 Create `apps/web/shared/lib/env.ts` — reads `API_BASE_URL`, dev default `http://127.0.0.1:8000` (not `localhost`), throws at module load in prod when unset. [F7]

## Phase 3: Domain Types (PR1, RED→GREEN)

- [x] 3.1 RED: `domains/menu/domain/pricing.test.ts` — `formatPrice(30)` → `"S/ 30.00"`; `formatPrice(0)` formats as a price, not blank. (actual `Intl` output separates "S/" from the amount with U+00A0, not a plain space — test literal corrected to match)
- [x] 3.2 GREEN: `domains/menu/domain/menu.ts` — `Variant`, `Pricing` (3-arm: `fixed | variants | unpriced`), `Product`, `Category`, `Menu`; no `sort_order` field.
- [x] 3.3 GREEN: `domains/menu/domain/pricing.ts` — module-level hoisted `Intl.NumberFormat('es-PE', {style:'currency', currency:'PEN'})`, `formatPrice()`.

## Phase 4: Infrastructure (PR1, RED→GREEN) [Req F5, F6]

- [x] 4.1 GREEN: `domains/menu/infrastructure/menu-wire.ts` — snake_case wire types mirroring `schemas/menu.py`. [F5]
- [x] 4.2 RED: `domains/menu/infrastructure/menu-mapper.test.ts` — table-driven: fixed, variants, unpriced, both-present (variants win), empty catalog, array order preserved at all 3 levels, `image_url: null → imageUrl: null`.
- [x] 4.3 GREEN: `domains/menu/infrastructure/menu-mapper.ts` — total mapper, never throws; precedence `variants > fixed > unpriced`. [F5]
- [x] 4.4 RED: extend/create infra test — non-2xx and 5s timeout → typed `MenuUnavailableError` (stubbed `fetch`). (also added a malformed-body case after review caught `response.json()`/`mapMenu()` running outside the try/catch — see Deviations)
- [x] 4.5 GREEN: `domains/menu/infrastructure/menu-api.ts` — `fetch` with `next:{revalidate:60}`, `AbortSignal.timeout(5000)`, reads `API_BASE_URL` via `shared/lib/env`, throws `MenuUnavailableError`. [F5, F7]
- [x] 4.6 Grep-verify: no `fetch`/HTTP import/wire type outside `infrastructure/`. [F5, F6]

## Phase 5: Application & Shell Wiring (PR1) [Req F4]

- [x] 5.1 Create `domains/menu/application/get-public-menu.ts` — calls `infrastructure/menu-api`, returns `Menu`.
- [x] 5.2 Create `apps/web/app/layout.tsx` — `next/font` (Bricolage Grotesque, Newsreader), `<html lang="es">`, imports `globals.css`.
- [x] 5.3 Create `apps/web/app/globals.css` — Tailwind v4 `@import` + `@theme` "maíz y limón" tokens.
- [x] 5.4 Create placeholder `apps/web/app/page.tsx` (temporary; replaced by redirect in PR2). [F4]
- [x] 5.5 Verify: `pnpm --filter @resthub/web test` and `build` green; dev server boots; no `domains/`→`app/` import. [F6]

**PR #1 status: all tasks complete, finish line met** — see apply-progress for full evidence.

**PR #1 finish line**: tests + build green, mapper proven against fixtures, dev boots.

## Phase 6: Presentation Components (PR2, Spanish copy) [Req M3, M4, M5, M6, M7]

- [x] 6.1 `presentation/price-tag.tsx` — exhaustive `switch(pricing.kind)`; `unpriced` → "Precio a consultar". [M3] (switch pulled into pure `price-tag-view.ts` for RED→GREEN Vitest coverage without jsdom)
- [x] 6.2 `presentation/variant-list.tsx` — non-empty tuple prop, agotado styling per variant. [M3, M4, M5]
- [x] 6.3 `presentation/sold-out-mark.tsx` — static "Agotado" element. [M4]
- [x] 6.4 `presentation/product-row.tsx` — name, `<img loading="lazy" decoding="async">` when `imageUrl` is set, else a deliberate `data-testid="product-image-placeholder"` box (never an omitted slot — see Correction Batch below, the first version of this task omitted the slot entirely for `imageUrl: null`), description, `PriceTag`, `SoldOutMark`; `available:false` shifts to `--agotado`. [M4, M6]
- [x] 6.5 `presentation/category-section.tsx` — `<section aria-labelledby>`, sticky `<h2>` band. [M5]
- [x] 6.6 `presentation/empty-menu.tsx` — "El menú aún no está publicado", centered, no red. [M7]
- [x] 6.7 `presentation/menu-board.tsx` — `categories.length === 0` ternary → `EmptyMenu`. [M1, M7] (ternary was originally pulled into pure `menu-board-view.ts` for RED→GREEN Vitest coverage without jsdom; jsdom/RTL landed in `320343b`, so the Refactor Batch below inlined the ternary back into `menu-board.tsx` and re-covered it with a rendered-DOM test)

## Phase 7: Routes & States (PR2) [Req M1, M2, M8, M9]

- [x] 7.1 Update `apps/web/app/page.tsx` → `redirect('/menu')` (`next/navigation`, temporary not permanent). [M2]
- [x] 7.2 Create `apps/web/app/menu/page.tsx` — async Server Component, calls `application/get-public-menu`, renders `MenuBoard`. [M1]
- [x] 7.3 Create `apps/web/app/menu/loading.tsx` — sticky band + 4 ghost rows, `aria-hidden`, `sr-only` "Cargando menú". (fixed post-review: sr-only status moved OUT of the `aria-hidden` subtree, which was silencing it)
- [x] 7.4 Create `apps/web/app/menu/error.tsx` (`'use client'`) — "Menú no disponible" + "Reintentar" (≥44px) calling `retry()`; never prints `error.message`. **Deviation**: uses `retry()`, not the literally-specified `reset()` — Next.js 16.3's `error.js` reference makes `retry()` the prop that re-fetches and re-renders the segment; `reset()` only clears local error state without re-fetching, so "Reintentar" would stay broken after a real backend recovery. Verified against `node_modules/next/dist/client/components/error-boundary.d.ts`.

## Phase 8: Verification (PR2)

- [x] 8.1 Manual: backend via SQLite `DATABASE_URL` override + `pnpm --filter @resthub/web dev`; load `/menu` at 360px — confirm M1, M3, M4, M5, M6, M7, M8. Done against a genuinely live backend (not simulated): root 307→/menu, seeded fixed/variants/agotado products render with correct precedence, order, and Spanish copy (see apply-progress for full curl evidence). 360px layout verified by CSS/flex reasoning (no headless browser available in this environment), not a screenshot — flagged as a residual gap.
- [x] 8.2 Verify M9: flip `is_available` in the backend, reconfirm reflected after the revalidate window. Done live via direct SQLite writes: immediately after the flip the page still showed the pre-flip state (bounded staleness proven), and updated after the 60s window plus one revalidation request.
- [x] 8.3 Re-run grep-verify (F4–F6) after PR2 additions. `fetch(` still confined to `infrastructure/menu-api.ts` (1 match); 0 wire-type references and 0 `app/`-rooted imports anywhere under `domains/`; `domains/menu/presentation/` now exists on disk, resolving the verify-report's WARNING.
- [x] 8.4 Confirm zero boolean props across `presentation/*` (composition-pattern check). Grepped all 7 component signatures — zero `: boolean` or `isX` props found.

**PR #2 finish line**: `/menu` renders the live contract; every proposal success criterion met.

## Correction Batch: Null image_url placeholder (bounded, post-verify)

`verify-report.md` recorded a CRITICAL: task 6.4's `product.imageUrl !== null && (<img .../>)` omitted the image slot entirely for a null `image_url`, contradicting the spec's explicit "never an omitted image slot" text. All three seeded products have `image_url: null`, so the gap was live on every row. `apply-progress.md` had also mischaracterized this exact behavior as intentional ("confirms the no-placeholder-box default") — that claim read the requirement backwards and has been corrected in place, not left standing.

Root cause of why this survived three apply/verify passes: the presentation-layer testing strategy extracted branching into pure functions (`price-tag-view.ts`, `availability-tone.ts`, `menu-board-view.ts`) and left JSX itself untested. The image-slot branch was never extracted into a pure function, so no test — pure or otherwise — ever exercised it.

- [x] C.1 RED: add `@testing-library/react` + `jsdom` as devDependencies; widen `vitest.config.mts`'s `include` glob to `domains/**/*.test.{ts,tsx}` (default `environment` stays `"node"` for existing pure-fn tests; the new DOM test opts into `jsdom` per-file via a `// @vitest-environment jsdom` docblock). Write `presentation/product-row.test.tsx` asserting a rendered `data-testid="product-image-placeholder"` element for `imageUrl: null` — watched it fail with `Unable to find an element by: [data-testid="product-image-placeholder"]` against the unfixed component.
- [x] C.2 GREEN: change `product-row.tsx`'s conditional from `&&` to a ternary; the `else` branch renders a decorative `<div data-testid="product-image-placeholder" aria-hidden="true" className="mb-2 aspect-video w-full rounded-sm bg-ground-raised/60" />` (same box footprint/rounding as the real `<img>`, same decorative/no-text treatment as its `alt=""` sibling, no hover-only affordance, no new tap target).
- [x] C.3 Correct `apply-progress.md`'s live-verification note from "confirms the no-placeholder-box default, M6" to state plainly that the missing placeholder was the CRITICAL defect this batch fixes.

**Correction batch finish line**: `pnpm --filter @resthub/web test` green (25/25, up from 23/23), `pnpm --filter @resthub/web lint` clean, grep-verify (F4–F6) re-run clean, `product-row.tsx` renders a placeholder for null images and the real `<img>` for present ones — both proven by rendered-DOM assertions, not pure-function inference.

## Closing Batch: variant sold-out coverage, spec amendment, accepted 360px deviation

Three bounded items closing the remaining verify-report gaps left explicitly out of scope by the prior correction batch.

- [x] D.1 `presentation/variant-list.test.tsx` — cover the `{!variant.available && <SoldOutMark />}` branch already implemented in `variant-list.tsx` (mirrors `product-row.test.tsx`): an unavailable variant renders "Agotado" and stays present (not filtered); an available variant renders no mark. Genuine RED obtained by temporarily disabling the already-correct production branch, confirming the test fails for the right reason, then reverting to GREEN (see apply-progress.md for the full transcript).
- [x] D.2 Amend `openspec/changes/web-public-menu/specs/web-app-foundation/spec.md`'s "Clean + Screaming domain tree" requirement so its text matches `design.md`'s "Decision: `shared/ui/` is not created this slice" — `shared/` MUST contain `lib/` this slice, `shared/ui/` MUST NOT exist until a second consumer needs a shared primitive. Explicit amendment note added in the requirement text itself.
- [x] D.3 Record the "Usable at 360px" scenario as an accepted deviation in `apply-progress.md` — no Playwright/Puppeteer/Cypress in this repo (confirmed twice), adding one is out of scope for this closing batch. Requirement text left unchanged; CSS/layout reasoning against `design.md`'s own 360px math recorded as the substitute evidence; a future headless-browser harness recorded as the closing follow-up.

**Closing batch finish line**: `pnpm --filter @resthub/web test` green (27/27, up from 25/25), `pnpm --filter @resthub/web lint` clean, spec wording matches its own accepted design decision, 360px gap explicitly recorded rather than silently unmentioned.

## Follow-up Batch: 360px scenario measured with Playwright

The closing batch's D.3 deviation named a Playwright harness as the follow-up needed to actually measure — not statically reason about — the "Usable at 360px" scenario. verify-report.md's SUGGESTION 1 pushed back that this follow-up had been carried across four verification sessions without being scheduled as real work. This batch schedules and closes it.

- [x] E.1 Add `@playwright/test` as a devDependency of `apps/web`; `playwright install chromium`.
- [x] E.2 `apps/web/playwright.config.ts` — separate runner from Vitest (`testDir: "./e2e"`, never matched by Vitest's `domains/**/*.test.{ts,tsx}` include glob). `webServer` starts only the Next.js dev server (same toolchain, genuinely reproducible); the backend is a separate Python/uv process documented in the config's own header comment with the exact manual commands, matching `README.md`'s dev loop.
- [x] E.3 `apps/web/e2e/menu-360.spec.ts` — sets a 360px viewport, then measures: `document.documentElement.scrollWidth <= clientWidth` (no horizontal scroll); every top-level product row shares the same left offset (single column, not a grid/multi-column layout); every element matching a broad tappable-element selector has a `boundingBox()` of at least 44x44px. The happy-path `/menu` render has zero interactive elements today (grep-confirmed, read-only menu) — that fact is asserted explicitly rather than silently passed over.
- [x] E.4 Proved the test can fail: temporarily added `min-width: 500px` to `body` in `globals.css`, re-ran, watched it fail with `document.documentElement.scrollWidth (500) must not exceed clientWidth (360)`, reverted, confirmed zero residual `git diff` and a passing re-run.

## Refactor Batch (2026-08-16): thermo-nuclear code-quality review — net deletion

A code-quality review of `domains/menu/presentation/` produced three findings, all landing as one bounded, behavior-preserving refactor batch. No spec, class value, markup structure, or copy changed — `price-tag-view.ts`/`price-tag.tsx` were reviewed and explicitly left alone.

- [x] R.1 Finding 1 — delete `menu-board-view.ts` and `menu-board-view.test.ts`. `resolveMenuBoardView` duplicated `MenuBoard`'s own `categories.length === 0` branch (the pure-function extraction existed only because jsdom/RTL were unavailable when it was written; both landed in `320343b`), and its test only proved a tagged union got constructed, not that spec M7's empty-state message actually renders. Inlined the ternary into `menu-board.tsx` and added `menu-board.test.tsx` (RTL): asserts the rendered empty-state text for `{ categories: [] }` and a rendered `<h2>` per category, in order, for a non-empty menu.
- [x] R.2 Finding 2 — collapse `AVAILABILITY_NAME_CLASS`/`AVAILABILITY_DESCRIPTION_CLASS`/`AVAILABILITY_PRICE_CLASS`/`AVAILABILITY_RULE_CLASS` (four parallel `Record<AvailabilityTone, string>`) into one `TONE_CLASSES: Record<AvailabilityTone, ToneClasses>` in `availability-tone.ts`. `ProductRow` and `VariantList` now take one import and read `tone.name`/`tone.description`/`tone.price`/`tone.rule`. Every class string kept byte-identical — confirmed by re-running the full Vitest + Playwright suite unchanged.
- [x] R.3 Finding 3 — delete `describeAvailabilityTone(available)` and `availability-tone.test.ts`. It only renamed a ternary (`available ? "available" : "soldOut"`); once R.2 collapsed the lookup to one record, the ternary folds into the key expression at each call site. `ProductRow` and `VariantList` still each read their own `available` off their own domain data to pick the key — no shared component takes a boolean prop, preserving the design intent the deleted comment protected.

**Refactor batch finish line**: `pnpm --filter @resthub/web test` → 25/25 (down from 27/27: -4 from the two deleted test files, +2 from the new RTL test — net proves more, asserts fewer redundant cases). `pnpm --filter @resthub/web lint` clean. `API_BASE_URL=http://127.0.0.1:8000 pnpm --filter @resthub/web build` compiles and prerenders `/menu` against the live seeded backend. `pnpm --filter @resthub/web test:e2e` → 1/1 (360px Playwright measurement, unchanged). Net diff across `domains/menu/presentation/`: 79 insertions, 100 deletions (-21 net lines) — confirmed net deletion, not a rearrangement. Two commits: `refactor(web): render the empty-catalog branch instead of tagged-unioning it`, `refactor(web): collapse the four availability-tone Records into one`.

**Follow-up batch finish line**: `pnpm --filter @resthub/web test:e2e` passes (1/1), the failure mode above was reproduced and reported, `pnpm --filter @resthub/web test` stays 27/27 (untouched, separate runner), `pnpm --filter @resthub/web lint` and `build` stay clean. The "Usable at 360px" scenario in `specs/web-public-menu/spec.md` is no longer an accepted deviation.
