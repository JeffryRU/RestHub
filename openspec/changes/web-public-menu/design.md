# Design: Public Menu Web App (web-public-menu)

## Technical Approach

A pnpm workspace is added at the repo root and `apps/web` is scaffolded with `create-next-app`,
then restructured into Clean + Screaming layers: a deliberately thin `app/` routing shell and a
sibling `domains/menu/{domain,application,infrastructure,presentation}` tree. `/menu` is an async
Server Component; the only `fetch` in the codebase lives in `domains/menu/infrastructure/menu-api.ts`
with `next: { revalidate: 60 }`. Wire DTOs mirror `apps/api/src/resthub/schemas/menu.py` exactly and
are mapped to domain entities at the boundary, so `openspec/specs/public-menu/spec.md` is *rendered*
faithfully — `price: null` becomes variant pricing, agotado rows stay visible and in order, empty
categories never reach the client because the backend already omits them.

Ships zero client JavaScript for menu content. Exactly one file is a Client Component
(`app/menu/error.tsx`), because Next.js requires it.

## Architecture Decisions

### Decision: pnpm workspace enumerates `apps/web` explicitly, never `apps/*`

| Option | Tradeoff | Decision |
|---|---|---|
| `packages: ["apps/web"]` | One line to edit per new JS app | **Chosen** |
| `packages: ["apps/*"]` | pnpm walks `apps/api`; harmless today, silently claims any future JS file in the Python tree | Rejected |

**Rationale**: UV roots at `apps/api/pyproject.toml` and never scans upward for `package.json`; pnpm
never reads `pyproject.toml`. The only place the two tools can collide is the workspace glob, so the
glob is the thing we make explicit. Ruff runs with `workdir: apps/api` and needs no `node_modules`
exclusion.

### Decision: scaffold order is root-workspace-first, then `--skip-install`

Create root `package.json` + `pnpm-workspace.yaml` **before** running create-next-app, invoke it with
`--skip-install`, then `pnpm install` from the repo root.

**Rationale**: create-next-app with `--use-pnpm` installs inside `apps/web` and drops
`apps/web/pnpm-lock.yaml`. A workspace must have exactly one lockfile at the root; recovering from the
nested one afterwards means deleting and re-resolving. Ordering is cheaper than repair.

**Invocation** (from repo root, after the two root files exist):

```
pnpm create next-app@latest apps/web --typescript --tailwind --eslint --app \
  --no-src-dir --import-alias "@/*" --turbopack --use-pnpm --skip-install --yes
```

create-next-app detects the existing `.git` and does not nest a repository. Accept defaults for any
prompt the installed version adds; `sdd-tasks` records the exact resolved invocation.

**Generated files deleted before the first commit** (so they never enter git history and cost zero
diff lines): `apps/web/public/*.svg` (all five), `apps/web/README.md` (replaced), `apps/web/app/page.tsx`
(replaced). **Kept**: `app/favicon.ico`, `next.config.ts`, `tsconfig.json`, `postcss.config.mjs`,
`eslint.config.mjs`, `next-env.d.ts`, `.gitignore`. **Kept and rewritten**: `app/layout.tsx`,
`app/globals.css`.

### Decision: no barrel `index.ts` files anywhere in `apps/web`

This resolves the tension the exploration flagged.

**Rationale**: Clean Architecture's barrel argument is about *controlling* a module's public surface.
In TypeScript, a barrel controls nothing — no tooling stops `import { X } from '.../domain/menu'`
alongside the barrel — so it buys the appearance of encapsulation without the enforcement, while
paying the real cost `bundle-barrel-imports` and `bundle-analyzable-paths` describe: every consumer
drags the folder's whole module graph. The enforcement mechanisms actually available here are file
placement, review, and a later ESLint `no-restricted-imports` zone rule; all three work identically
with or without a barrel. Consumers import full paths (`@/domains/menu/application/get-public-menu`).

**Revisit trigger**: extracting a domain into a separately published workspace package. A
`package.json` `exports` field *is* tool-enforced encapsulation, and a barrel then earns its place.

### Decision: `application/` imports `infrastructure/` directly — no injected port

| Option | Tradeoff | Decision |
|---|---|---|
| Direct import | Straight `app → application → infrastructure` line, greppable, satisfies the proposal criterion literally | **Chosen** |
| `MenuGateway` port injected from `app/menu/page.tsx` | Textbook inversion, but puts an infrastructure import into `app/` and adds a type + arg for one implementation | Rejected |

**Rationale**: the use case is a pass-through today. Its value is not abstraction — it is keeping
`app/` free of *any* infrastructure import so the proposal's success criterion ("no fetch, HTTP, or
wire type outside `infrastructure/`") stays a one-command grep. The real logic lives in the mapper,
which is already a pure function testable with no I/O. **Revisit trigger**: a second data source, or a
cached/uncached split.

### Decision: `shared/ui/` is not created this slice

Only `shared/lib/env.ts` materializes. Git cannot track an empty directory and a stub file is noise.
This narrows the proposal's `shared/{ui,lib}` scope: Screaming Architecture is validated by naming
what exists. `PriceTag` and `SoldOutMark` are menu vocabulary, not generic primitives, so they belong
in `domains/menu/presentation/` regardless.

### Decision: pricing is a three-arm discriminated union, normalized by a total mapper

`apps/api` enforces `own price XOR variants` only in `ensure_exclusive_price()`, which is called by
`scripts/seed.py` — **never in the request path**. Two wire fields (`price: number | null`,
`variants: []`) span four states, and the frontend can assume none of them.

| Option | Tradeoff | Decision |
|---|---|---|
| Three-arm union, total mapper, never throws | Illegal data becomes a *visible* state; public page always renders | **Chosen** |
| Two-arm union, mapper throws on the third state | One bad row 500s the entire menu | Rejected |
| Carry `price`/`variants` unchanged into the domain | Every presentation component re-derives the invariant; four states leak to the view | Rejected |
| Runtime schema validation (zod) | A dependency and a second source of truth for a contract already spec-tested upstream, with the same throw-on-public-page failure mode | Rejected — revisit at user-supplied input |

**Normalized at the boundary, not trusted.** Precedence is explicit and deterministic:

```
variants.length > 0        → { kind: 'variants', variants }   // wins even if price is also set
price !== null             → { kind: 'fixed', amount: price }
otherwise                  → { kind: 'unpriced' }
```

Variants win the both-present collision because a single fixed price would *hide* orderable options;
showing variants is strictly the more informative rendering.

### Decision: base URL is `API_BASE_URL`, server-only, defaulting to `127.0.0.1`

Not `NEXT_PUBLIC_API_BASE_URL`. A `NEXT_PUBLIC_` prefix inlines the value into the client bundle and
publicly commits to an internal URL; this slice never fetches from the browser. Dev default is
`http://127.0.0.1:8000` — **not `localhost`**, because Node resolves `localhost` to IPv6 `::1` first
while uvicorn binds IPv4 by default, producing an ECONNREFUSED that looks like a dead backend.
`shared/lib/env.ts` returns the default in development and throws at module load in production when
unset. `apps/web/.env.example` is committed; `.env.local` is ignored.

### Decision: failure and emptiness are different screens

`menu-api.ts` throws a typed `MenuUnavailableError` on non-2xx, on network failure, and on
`AbortSignal.timeout(5000)`; `app/menu/error.tsx` catches it. Returning an empty menu on failure would
render a screen indistinguishable from a genuinely empty catalog — a lie the diner cannot detect. The
5s timeout keeps an unreachable backend from pinning TTFB for the platform's full request timeout.

### Decision: `/` uses temporary `redirect()`, not `permanentRedirect()`

A 308 is cached by browsers effectively forever and cannot be recalled. `/` is a plausible future
landing page, so the redirect stays reversible.

### Decision: plain `<img>` this slice, not `next/image`

Every seeded product has `image_url: null`. `next/image` requires `images.remotePatterns` to allowlist
a host that has not been chosen yet, and an unlisted host makes it **throw at request time** — turning
a nullable nicety into a page failure. A plain `<img loading="lazy" decoding="async">` inside a fixed
aspect box has no such coupling, at the cost of one documented
`// eslint-disable-next-line @next/next/no-img-element`. **Revisit** when an image host exists.

## Data Flow

```
Browser ──GET /menu──▶ app/menu/page.tsx        (async Server Component)
                            │
                            ▼
                  application/get-public-menu.ts
                            │
                            ▼
                  infrastructure/menu-api.ts ──HTTP──▶ FastAPI GET /public/menu
                            │  next:{revalidate:60}          (server→server;
                            │  AbortSignal.timeout(5000)      CORS NOT exercised)
                            ▼
                  infrastructure/menu-mapper.ts   MenuWire ─▶ Menu (total, never throws)
                            │
                            ▼
                  presentation/menu-board.tsx ─▶ CategorySection ─▶ ProductRow ─▶ PriceTag
                                                                              └▶ VariantList
```

Sequence, including the two failure exits:

```
page.tsx │ get-public-menu │ menu-api │ mapper │ FastAPI
   │─────────▶│                                  │
   │          │──────────────▶│                  │
   │          │               │─── GET ─────────▶│
   │          │               │◀── 200 JSON ─────│
   │          │               │─────▶│ map       │
   │          │               │◀─────│ Menu      │
   │◀─────────│◀──────────────│                  │
   │ categories.length === 0 ─▶ <EmptyMenu/>      │
   │                                              │
   │ non-2xx | network | 5s timeout               │
   │   └─▶ throw MenuUnavailableError ─▶ app/menu/error.tsx ('use client')
```

## File Changes

Layer key: **L0** framework/config · **L1** domain (imports nothing) · **L2** application ·
**L3** infrastructure · **L4** presentation · **L5** routing shell.

| File | Action | Layer | May import |
|---|---|---|---|
| `package.json` | Create | L0 | — (private root, `packageManager`, `engines.node >=24`, `dev:web`/`build:web`/`lint:web`/`test:web` filters) |
| `pnpm-workspace.yaml` | Create | L0 | — (`packages: ["apps/web"]`) |
| `.gitignore` | Modify | L0 | — (`node_modules/`, `.next/`, `.env*.local`) |
| `apps/web/package.json` | Create | L0 | — (`@resthub/web`, private) |
| `apps/web/{next.config.ts,tsconfig.json,postcss.config.mjs,eslint.config.mjs,next-env.d.ts,.gitignore}` | Create | L0 | generated, unmodified |
| `apps/web/vitest.config.ts` | Create | L0 | node env, includes `domains/**/*.test.ts` only |
| `apps/web/.env.example` | Create | L0 | — |
| `apps/web/README.md` | Create | L0 | dev loop **including the SQLite `DATABASE_URL` override** |
| `apps/web/shared/lib/env.ts` | Create | L0 | — |
| `apps/web/domains/menu/domain/menu.ts` | Create | L1 | **nothing** |
| `apps/web/domains/menu/domain/pricing.ts` | Create | L1 | `./menu` |
| `apps/web/domains/menu/infrastructure/menu-wire.ts` | Create | L3 | **nothing** |
| `apps/web/domains/menu/infrastructure/menu-mapper.ts` | Create | L3 | `./menu-wire`, `../domain/menu` |
| `apps/web/domains/menu/infrastructure/menu-api.ts` | Create | L3 | `./menu-wire`, `./menu-mapper`, `@/shared/lib/env` |
| `apps/web/domains/menu/infrastructure/menu-mapper.test.ts` | Create | L3 | `./menu-mapper` |
| `apps/web/domains/menu/domain/pricing.test.ts` | Create | L1 | `./pricing` |
| `apps/web/domains/menu/application/get-public-menu.ts` | Create | L2 | `../domain/menu`, `../infrastructure/menu-api` |
| `apps/web/domains/menu/presentation/menu-board.tsx` | Create | L4 | `../domain/*`, sibling L4 |
| `apps/web/domains/menu/presentation/category-section.tsx` | Create | L4 | `../domain/*`, sibling L4 |
| `apps/web/domains/menu/presentation/product-row.tsx` | Create | L4 | `../domain/*`, sibling L4 |
| `apps/web/domains/menu/presentation/price-tag.tsx` | Create | L4 | `../domain/*`, sibling L4 |
| `apps/web/domains/menu/presentation/variant-list.tsx` | Create | L4 | `../domain/*`, sibling L4 |
| `apps/web/domains/menu/presentation/sold-out-mark.tsx` | Create | L4 | — |
| `apps/web/domains/menu/presentation/empty-menu.tsx` | Create | L4 | — |
| `apps/web/app/layout.tsx` | Create | L5 | `next/font/google`, `./globals.css` |
| `apps/web/app/globals.css` | Create | L5 | Tailwind v4 `@import` + `@theme` tokens |
| `apps/web/app/page.tsx` | Create | L5 | `next/navigation` (`redirect('/menu')`) |
| `apps/web/app/menu/page.tsx` | Create | L5 | L2 + L4 only |
| `apps/web/app/menu/loading.tsx` | Create | L5 | — |
| `apps/web/app/menu/error.tsx` | Create | L5 | `'use client'` — the only one |
| `apps/web/public/*.svg`, `apps/web/README.md` (generated) | Delete | — | pruned pre-commit |
| `openspec/config.yaml` | Modify | — | `apps/web` planned → actual |

**Nothing under `domains/` ever imports from `app/`. Nothing outside `infrastructure/` names `fetch`,
a URL, or a snake_case field.**

## Interfaces / Contracts

Wire types mirror `schemas/menu.py` field-for-field. `price` is a JSON **number** (`30.0` / `null`)
because of the Pydantic `field_serializer` — never a string.

```ts
// infrastructure/menu-wire.ts — snake_case stops here
type ProductVariantWire = { id: number; name: string; price: number; sort_order: number; is_available: boolean };
type ProductWire = { id: number; name: string; description: string | null; price: number | null;
                     is_available: boolean; image_url: string | null; sort_order: number;
                     variants: ProductVariantWire[] };
type CategoryWire = { id: number; name: string; slug: string; sort_order: number; products: ProductWire[] };
type MenuWire = { categories: CategoryWire[] };
```

```ts
// domain/menu.ts — no sort_order, no fetch, no framework
export type Variant = { readonly id: number; readonly name: string; readonly amount: number; readonly available: boolean };

export type Pricing =
  | { readonly kind: 'fixed'; readonly amount: number }
  | { readonly kind: 'variants'; readonly variants: readonly [Variant, ...Variant[]] }  // non-empty at type level
  | { readonly kind: 'unpriced' };

export type Product = { readonly id: number; readonly name: string; readonly description: string | null;
                        readonly imageUrl: string | null; readonly available: boolean; readonly pricing: Pricing };
export type Category = { readonly id: number; readonly name: string; readonly slug: string;
                         readonly products: readonly Product[] };
export type Menu = { readonly categories: readonly Category[] };
```

`sort_order` is deliberately **absent** from the domain types. Ordering is a property of the list, not
of an item; the mapper preserves backend array order and the arrays are `readonly`, so presentation
cannot re-sort and has nothing to re-sort by. "The array order *is* the menu order" becomes a
type-level fact instead of a convention. A mapper test pins it.

`domain/pricing.ts` formats with a **module-level hoisted** `Intl.NumberFormat('es-PE', { style:
'currency', currency: 'PEN' })` → `S/ 30.00`. Constructing a formatter per row is the single most
expensive avoidable thing on this page.

## Component Composition

Server/Client boundary: **everything is a Server Component except `app/menu/error.tsx`.** No client
data library, no hydration for menu content.

| Component | Props | Notes |
|---|---|---|
| `MenuBoard` | `{ menu: Menu }` | `categories.length === 0` ternary → `<EmptyMenu />` |
| `CategorySection` | `{ category: Category }` | `<section aria-labelledby>` + sticky `<h2>` band |
| `ProductRow` | `{ product: Product }` | name, optional `<img>`, description, `<PriceTag>`, `<SoldOutMark>` |
| `PriceTag` | `{ pricing: Pricing }` | exhaustive `switch` on `pricing.kind` |
| `VariantList` | `{ variants: readonly [Variant, ...Variant[]] }` | never renders empty — unrepresentable |
| `SoldOutMark` | none | static element |
| `EmptyMenu` | none | static |

**Zero boolean props in this slice**, and that is a consequence of the domain model rather than
discipline:

- The obvious boolean, `<PriceTag isVariant />`, is eliminated because the discriminated union already
  carries the answer. The discriminant *replaces* the boolean prop — `architecture-avoid-boolean-props`.
- The second obvious boolean, `<ProductRow dimmed />` / `<ProductRow isUnavailable />`, is eliminated
  because unavailability is expressed by *rendering* `<SoldOutMark />`, an explicit element, rather
  than threading a mode flag down —`patterns-explicit-variants`.
- `product.available` is read inside `ProductRow` to choose that subtree. That is domain data on an
  entity, not an API knob on a component; the rule governs props, not fields.
- No `renderX` props. `CategorySection` composes `ProductRow` directly; with one product shape,
  render-props buy nothing — `patterns-children-over-render-props`.

`product-row.tsx`, not the exploration's `product-card.tsx`: a card implies a bounded box with an
image, and every seeded product has none. The mobile menu reads as a list of rows and the filename
should say so.

## Visual Design Direction

**Subject**: a Peruvian *cecinería* — smoked, salted pork from San Martín, chicha morada, lime.
**Audience**: a diner at the table, phone in hand, deciding in under a minute, often in low light.
**The page's single job**: find the dish and its price.

**Rejected up front**: cream + high-contrast serif + terracotta is precisely what "Peruvian restaurant
menu" generates by default; near-black with one acid accent is the second default. Neither is chosen
here.

**Palette — "maíz y limón"**, derived from what is literally on this menu (chicha morada's purple
maize, the lime squeezed over cecina):

| Token | Hex | Use |
|---|---|---|
| `--ground` | `#241030` | page, deep maize purple — not black, not cream |
| `--ground-raised` | `#33193F` | sticky category band, hairline rules |
| `--bone` | `#F4EFE5` | product names, headings (≈14:1 on ground) |
| `--bone-dim` | `#B9AEC0` | descriptions (≈8:1) |
| `--lima` | `#CBF24B` | **prices only** — the page's single saturated color (≈11:1) |
| `--agotado` | `#8A7B93` | sold-out rows |

No red anywhere. Sold out is a fact, not an alarm. Light-on-dark also suits a dim dining room and
costs less battery on OLED.

**Typography** — two variable families, self-hosted via `next/font/google` (zero layout shift, no
external request):

- **Bricolage Grotesque** — restaurant name, category headings, product names, prices. A humanist
  grotesque with an optical-size axis; deliberately not Inter and not a Playfair-style display serif.
- **Newsreader**, italic — dish descriptions only. An italic text face for the description line is
  genuine printed-menu vernacular and reads warmer than a second grotesque weight.

Scale (1.25 modular, 16px base): `0.833rem` variant names and the sold-out tag · `1rem` descriptions ·
`1.125rem` product names **and prices** (price never outshouts the dish) · `2rem` category headings ·
`2.75rem` page title, used exactly once. Line-height `1.15` display, `1.5` descriptions. Prices use
`font-variant-numeric: tabular-nums`.

**Signature — the price rail.** Every price on the page, product and variant alike, sits on one
right-aligned vertical rail in lime with tabular figures. The menu becomes two scannable columns:
dish names left, one unbroken column of prices right. It is the one bold move, it is the diner's
actual task, and everything else stays quiet — no cards, no shadows, no gradients, radii ≤2px.

**Three levels on 360px — hierarchy by rule, not by indent.** Indenting three levels eats a small
screen, so each level gets a different device instead:

```
│◀───────────── 360px, 16px gutters ─────────────▶│
┌─────────────────────────────────────────────────┐
│ CECINAS                                         │ ← sticky band, --ground-raised, full-bleed
├─────────────────────────────────────────────────┤ ← 1px rule
│ Plato de cecinas                        S/ 30.00│ ← baseline-aligned, price pinned right
│ Cecinas caseras con papas sancochadas.          │ ← Newsreader italic, --bone-dim
├─────────────────────────────────────────────────┤
│ Fuente de cecinas                               │
│ Fuente familiar para compartir.                 │
│ │ Porción 1                           S/ 40.00  │ ← 1px lime-dim rule, 12px inset (NOT indent)
│ │ Porción 2                           S/ 60.00  │
├─────────────────────────────────────────────────┤
│ BEBIDAS                                         │
├─────────────────────────────────────────────────┤
│ Chicha morada              AGOTADO      S/ 8.00 │ ← all --agotado; drops off the lime rail
└─────────────────────────────────────────────────┘
```

Level 1 = a full-bleed sticky band. Level 2 = a hairline-separated row, 14px vertical padding. Level 3
= a 12px inset behind a 1px vertical rule — "belongs to the dish above" stated in 1px instead of 24px
of padding. The sold-out row keeps its position and order and simply leaves the lime rail, so the
price column visually reports availability without a word.

Budget at 360px: 328px content − 72px price − 16px gap = 240px for the name. "Fuente de cecinas" fits
on one line; longer names wrap while the price stays pinned (`flex`, `align-items: baseline`,
name `1 1 auto`, price `0 0 auto`).

**Motion budget: zero, deliberately.** The page ships no client JS, so there is nothing to animate on
hydration, and a menu is read rather than experienced. `prefers-reduced-motion` is satisfied by
construction. Nothing in this slice is tappable except the error screen's single "Try again" control,
which gets the ≥44px target — the proposal's tap-target criterion applies to exactly one element and
saying so is more useful than implying a page full of controls.

## Error, Loading and Empty States

| State | File / branch | Behavior |
|---|---|---|
| Cold or revalidating render | `app/menu/loading.tsx` | Server-rendered skeleton: one band + 4 ghost rows, `aria-hidden`, plus `sr-only` "Loading menu". Rarely seen behind ISR; it exists for cold-cache and post-error retry. |
| Backend unreachable / non-2xx / 5s timeout | `app/menu/error.tsx` (`'use client'`) | "Menu unavailable" + "Try again" calling `reset()`. **Never prints `error.message`** — it can carry the internal base URL. Errors do not apologize and are not vague. |
| Empty catalog | `MenuBoard` → `EmptyMenu` | "The menu isn't published yet." Quiet, centered, no red. **Visually distinct from the error screen** — an empty result and a failed request must never look alike. |
| `imageUrl === null` | `ProductRow` | The designed default (100% of seeded rows): a typographic row with **no placeholder box, no gray rectangle**. Non-null renders a lazy `<img>` in a fixed aspect box. |
| Product `available === false` | `ProductRow` | Row stays in place and in `sort_order`. Name, description and price shift to `--agotado`; `<SoldOutMark />` renders. Never filtered — spec requirement. |
| Variant `available === false` | `VariantList` | Same treatment at variant level; the variant row stays. |
| All variants unavailable, product available | — | Not special-cased. Each variant reports itself; inventing a product-level rollup would state something the backend never said. |
| `pricing.kind === 'unpriced'` | `PriceTag` | "Price on request". The illegal-but-reachable state renders as information, not as a blank or `NaN`. |

## Testing Strategy

`strict_tdd: true` is in force. Vitest (node environment only — no jsdom, no React Testing Library) is
added and scoped to pure functions.

| Layer | What to test | Approach |
|---|---|---|
| Unit (domain) | `formatPrice` → `S/ 30.00`; `0` formats as a price, not as blank | Vitest, pure |
| Unit (infrastructure) | Mapper: `fixed`, `variants`, `unpriced`, both-present precedence, empty catalog, **array order preserved at all three levels**, `image_url: null` → `imageUrl: null` | Table-driven Vitest over hand-written `MenuWire` fixtures; RED before the mapper exists |
| Integration | `menu-api.ts` non-2xx and timeout → `MenuUnavailableError` | Vitest with a stubbed `fetch` |
| Presentation | — | **No runner this slice.** jsdom + RTL is a second, heavier dependency for markup that carries no logic; the logic was pulled into the mapper and the union precisely so this stays true. |
| E2E / browser | — | Out of scope per proposal |
| Manual | `/menu` against a live backend on a 360px viewport | Documented in `apps/web/README.md` with the SQLite `DATABASE_URL` override |

Backend `uv run pytest` is unaffected; no `apps/api` file changes.

## Threat Matrix

**N/A — no routing, shell, subprocess, VCS/PR automation, executable-file classification, or
process-integration boundary.** Every row of `references/threat-matrix.md` concerns SDD tooling
boundaries (git repository selection, commit/push state, PR command composition, documentation-like
path classification). This change adds Next.js *URL* routes and one outbound HTTP call; it executes no
shell command, spawns no subprocess, and automates no VCS or PR operation. No adversarial rows are
manufactured.

## Migration / Rollout

No data migration. No backend change. No feature flag — `/menu` does not exist until this ships.
Rollback is deletion: `apps/web/`, root `package.json`, `pnpm-workspace.yaml`, `pnpm-lock.yaml`, the
`.gitignore` and `openspec/config.yaml` edits. Nothing else imports them.

## Review Workload Forecast

`review_budget_lines: 400`; `delivery_strategy: auto-chain`. **The estimate exceeds the budget, so a
slice boundary is proposed.** (`sdd-tasks` owns the formal guard lines; this is the design-side input.)

| Area | Files | Authored lines |
|---|---|---|
| Root workspace (`package.json`, `pnpm-workspace.yaml`, `.gitignore`) | 3 | 30 |
| `shared/lib/env.ts`, `.env.example`, `apps/web/README.md` | 3 | 58 |
| `domain/{menu,pricing}.ts` | 2 | 60 |
| `infrastructure/{menu-wire,menu-mapper,menu-api}.ts` | 3 | 107 |
| `application/get-public-menu.ts` | 1 | 10 |
| Unit tests (mapper + pricing + api) | 3 | 95 |
| `app/{layout,page}.tsx` | 2 | 37 |
| `app/menu/{page,loading,error}.tsx` | 3 | 80 |
| `presentation/*` (7 files) | 7 | 155 |
| `app/globals.css` (`@theme` tokens) | 1 | 70 |
| `openspec/config.yaml` | 1 | 4 |
| **Authored total** | **29** | **~706** |
| create-next-app output, unmodified (`tsconfig`, `eslint.config`, `next.config`, `postcss.config`, `.gitignore`, `next-env.d.ts`, `apps/web/package.json`) | 7 | ~175 (regenerable) |
| `pnpm-lock.yaml` | 1 | ~2600 (generated) |

Generated artifacts are excluded from the authored count under `sdd-phase-common.md` §E while
remaining in snapshot identity. **Risk**: create-next-app output is regenerable-from-a-recorded-command
rather than a golden in the strict sense; if a reviewer counts it as authored, PR #1 lands at ~546 and
needs a further cut. `sdd-tasks` should confirm this classification before apply.

**Proposed chain — two PRs.** PR #1 targets the feature branch; PR #2 targets PR #1's branch.

| PR | Capability | Contents | Authored | Finish line |
|---|---|---|---|---|
| #1 | `web-app-foundation` | Workspace, scaffold + prune, configs, Vitest, `env.ts`, domain types, wire types, mapper, api, use case, unit tests, `app/layout.tsx`, minimal `app/page.tsx` shell, README, `openspec/config.yaml` | **~371** | `pnpm --filter @resthub/web test` green, `build` green, dev server boots, mapper proven against fixtures |
| #2 | `web-public-menu` | `app/menu/{page,loading,error}.tsx`, `app/page.tsx` → `redirect('/menu')`, all 7 presentation components, `globals.css` token layer, `next/font` wiring | **~335** | `/menu` renders the live contract; every proposal success criterion met |

The cut is vertical: PR #1 is "the menu is fetched, modeled and provably mapped"; PR #2 is "the menu is
on screen". Each is autonomously verifiable and independently revertible — reverting #2 leaves a
working, tested domain layer. **Priced cost**: ~12 lines of churn, because PR #1's placeholder
`app/page.tsx` is replaced by the redirect in PR #2. That is a fair price for two reviewable PRs.

## Open Questions

- [ ] **UI chrome is English while the menu content is Spanish.** Per the standing project language
      convention, "Sold out", "Menu unavailable", "Try again" and "The menu isn't published yet" ship in
      English, while dish names and descriptions arrive from the backend in Spanish. A Peruvian diner
      will read a mixed-language screen. `<html lang="es">` is set because the dominant *content* is
      Spanish and `lang` drives screen-reader pronunciation. **This should be revisited before any real
      deployment** — it is a convention/user conflict, not an oversight.
- [ ] **Currency is assumed PEN.** The backend exposes a bare number with no currency field. `S/` is
      inferred from the seed data. If a second locale ever appears, currency belongs in the contract.
- [ ] `revalidate: 60` is a starting point (carried from the proposal). A dish selling out mid-service
      stays visible for up to a minute. Tighten to 30 if service reports it as noticeable.
- [ ] `CORS_ORIGINS` stays unverified after this slice. A Server Component fetch is server-to-server
      and never exercises it; a green `/menu` is **not** evidence that CORS is wired correctly.
- [ ] The Clean + Screaming dependency rule is not self-enforcing. An ESLint `no-restricted-imports`
      zone rule (forbidding `app/` → `infrastructure/` and any `domains/` → `app/` import) is the
      follow-up the proposal already deferred.
