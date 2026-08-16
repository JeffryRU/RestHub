# Delta for web-public-menu

## ADDED Requirements

### Requirement: Full contract rendered, server-side

`/menu` MUST render every category, product, and variant returned by a live `GET /public/menu` (per `openspec/specs/public-menu/spec.md`), server-rendered with no client-side fetch before first paint.

#### Scenario: Full menu rendered

- GIVEN a live `GET /public/menu` response with categories, products, and variants
- WHEN a user navigates to `/menu`
- THEN every category, product, and variant in the response appears in the rendered HTML
- AND no client-side fetch runs before first paint

### Requirement: Root redirects to /menu

`/` MUST redirect to `/menu`.

#### Scenario: Root redirect

- GIVEN a request to `/`
- WHEN the response is inspected
- THEN it redirects to `/menu`

### Requirement: Varianted products show variant pricing, never 0/null/blank

A product with `price: null` (per the backend's exclusive price rule) MUST display each variant's own price. The product's own price area MUST NOT show `0`, `null`, or blank.

#### Scenario: Variant prices shown, no fallback zero

- GIVEN a product with `price: null` and variants priced S/40 and S/60
- WHEN `/menu` renders it
- THEN both variant prices are visibly displayed
- AND the product's own price area never renders as `0`, `null`, or empty text

### Requirement: Agotado items rendered and visibly marked, never filtered

A product or variant with `is_available: false` MUST still render, with a visible unavailable/sold-out indicator distinguishable from available items.

#### Scenario: Agotado product visible

- GIVEN a product with `is_available: false`
- WHEN `/menu` renders its category
- THEN the product appears with a visible "unavailable" indicator and is not filtered out

#### Scenario: Agotado variant visible

- GIVEN an available product with a variant `is_available: false`
- WHEN `/menu` renders that product
- THEN the variant appears with a visible "unavailable" indicator and is not filtered out

### Requirement: Rendering preserves backend sort_order

Categories, products, and variants MUST render in the exact array order the backend returns (already `sort_order` ascending per `public-menu` spec). The frontend MUST NOT re-sort, reverse, or otherwise reorder.

#### Scenario: Order matches response array order

- GIVEN a `GET /public/menu` response pre-ordered by `sort_order` at every level
- WHEN `/menu` renders the tree
- THEN categories, products within each category, and variants within each product appear in that exact order

### Requirement: Null image_url renders a deliberate placeholder

A product with `image_url: null` MUST render a designed placeholder state, never a broken `<img>` element and never an omitted image slot.

#### Scenario: Missing image shows placeholder

- GIVEN a product with `image_url: null`
- WHEN `/menu` renders that product's card
- THEN a deliberate placeholder appears in the image slot, not a broken image icon

### Requirement: Empty catalog renders a deliberate empty state

When `GET /public/menu` returns `categories: []`, `/menu` MUST render a deliberate empty-state message, not a blank page or unhandled error.

#### Scenario: Empty catalog shows empty state

- GIVEN `GET /public/menu` returns `{"categories": []}`
- WHEN a user navigates to `/menu`
- THEN a visible message communicates the menu is currently empty
- AND no blank page, stack trace, or crash occurs

### Requirement: Mobile-first single column, >=44px tap targets, no hover-only affordances

At a 360px viewport, `/menu` MUST render single-column and usable without horizontal scroll. Every tappable element MUST have a touch target of at least 44x44px. No functionality MAY depend solely on `:hover`.

#### Scenario: Usable at 360px

- GIVEN a viewport 360px wide
- WHEN `/menu` is rendered
- THEN content lays out in a single column with no horizontal scroll
- AND every tappable element measures at least 44x44px
- AND no affordance is accessible only via hover

### Requirement: Menu data refreshed within a bounded window

`/menu` SHOULD serve server-rendered data no more stale than a bounded revalidation window (proposal default: ~60s) so `is_available` flips are reflected without a full redeploy. (Open item: the exact window is a design-phase tuning decision, not fixed by this spec.)

#### Scenario: Stale data bounded

- GIVEN the backend catalog changes an item's `is_available` flag
- WHEN `/menu` is requested again after the revalidation window elapses
- THEN the updated availability is reflected without a redeploy
