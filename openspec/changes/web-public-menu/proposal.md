# Proposal: Public Menu Web App (web-public-menu)

## Intent

The backend serves a fully specified menu at `GET /public/menu`, but nobody can read it: the repo has no frontend and no JS tooling at all. This slice puts the menu on a phone screen and, unavoidably, sets the monorepo's frontend precedent — package manager, workspace layout, folder architecture.

## Scope

### In Scope

- Root workspace files (`package.json`, `pnpm-workspace.yaml`) — first JS tooling in the repo.
- `apps/web` via `create-next-app` (App Router, TypeScript, Tailwind, ESLint, `--no-src-dir`, alias `@/*`), demo assets pruned.
- Clean + Screaming tree: thin `app/`; sibling `domains/menu/{domain,application,infrastructure,presentation}`; `shared/{ui,lib}`.
- `/menu` as a Server Component rendering the whole contract, mobile-first; `/` redirects to it.
- Hand-written wire types confined to `infrastructure/`, mapped to `domain/` types at the boundary.
- Backend base URL as env var, plus documented dev loop.

### Out of Scope

- `domains/orders`, `kitchen`, `admin` — not even empty folders.
- Client Components, client data libraries, interactivity, search/filter.
- OpenAPI type generation, backend changes, auth, CI, deployment, browser/e2e tests.
- Lint rules enforcing the dependency direction (follow-up).

## Capabilities

### New Capabilities

- `web-app-foundation`: JS workspace, `apps/web` scaffold, and the binding Clean + Screaming folder/dependency convention.
- `web-public-menu`: faithful mobile-first rendering of the `/public/menu` contract.

### Modified Capabilities

- None. Backend `public-menu` requirements are unchanged; this change consumes them.

## Approach

**Decision (a) — package manager: pnpm.** Native workspace support for a monorepo that will grow past `apps/api`; its non-flat `node_modules` blocks phantom dependencies, the same discipline the architecture enforces at folder level. Cost: one bootstrap step npm would not need. Rejected: npm (loose hoisting silently permits undeclared imports), bun (second runtime, no gain here).

**Decision (b) — sibling `domains/` tree: adopted and binding.** `app/` folder names are a URL contract and cannot scream business domain. Colocation under `app/menu/_domain` is rejected because domain location would then follow a URL segment — a future admin screen editing menu data would split one domain across two route trees. Cost: one thin pass-through per route.

Flow: `/menu` (async Server Component) → `application/get-public-menu` → `infrastructure/menu-api` fetch with `next: { revalidate: 60 }`. Presentation takes shaped props and never fetches.

Rendering is contract-faithful, not reinterpreted: `price: null` shows variant pricing (never `0`), `is_available: false` renders visibly unavailable and is never filtered, `sort_order` ascending at all three levels, null `image_url` is a designed state.

Open for review: `/menu` canonical with `/` redirecting (vs. menu at `/`); `revalidate: 60` as a starting point.

## Affected Areas

| Area | Impact | Description |
|------|--------|-------------|
| root `package.json`, `pnpm-workspace.yaml` | New | First JS workspace in the repo |
| `apps/web/` | New | Scaffold, domain tree, `/menu` route |
| `openspec/config.yaml` | Modified | `apps/web` moves from planned to actual |
| `apps/api/` | None | No backend change this slice |

## Risks

| Risk | Likelihood | Mitigation |
|------|------------|------------|
| Convention not self-enforcing; `fetch` lands in `app/` | High | Document rule in `AGENTS.md`; lint rule as follow-up |
| Package-manager choice binds the monorepo | Med | Decided explicitly; reversible while one lockfile exists |
| `CORS_ORIGINS` unverified — server-side fetch never exercises it | High | Record as known gap; verify at first client-side call |
| Hand-written types drift from backend | Med | Confined to one file; revisit generation at second domain |
| Contributor runs README `docker compose up` and stalls | Med | Document the SQLite `DATABASE_URL` override |

## Rollback Plan

Delete `apps/web/`, root `package.json`, `pnpm-workspace.yaml`, `pnpm-lock.yaml`, and revert the `openspec/config.yaml` edit. Nothing else imports them and no backend code changes, so removal is complete.

## Dependencies

- Node LTS 24 and pnpm available locally.
- Backend reachable at a configured base URL with seeded catalog data.

## Success Criteria

- [ ] `/menu` renders every category, product, and variant from a live `GET /public/menu`.
- [ ] Varianted products show variant pricing, never `0` or blank.
- [ ] Agotado items are visible and marked unavailable, not filtered.
- [ ] Order follows `sort_order` ascending at all three levels.
- [ ] Empty catalog and null `image_url` render as deliberate states.
- [ ] Usable single-column at 360px, tap targets ≥44px, no hover-only affordances.
- [ ] No `fetch`, HTTP, or wire type outside `domains/menu/infrastructure/`; `app/` holds only routing and composition.
