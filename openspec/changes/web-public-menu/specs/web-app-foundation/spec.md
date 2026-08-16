# Delta for web-app-foundation

## ADDED Requirements

### Requirement: Root pnpm workspace

The repo MUST have a root `package.json` and `pnpm-workspace.yaml` declaring `apps/web` as a workspace member. Package manager MUST be pnpm; no competing lockfile MAY exist at root.

#### Scenario: Workspace files declare apps/web

- GIVEN the repository root
- WHEN `package.json`, `pnpm-workspace.yaml`, and `pnpm-lock.yaml` are inspected
- THEN all three exist and `apps/web` is a workspace member
- AND no `package-lock.json` or `yarn.lock` exists at root

### Requirement: apps/web Next.js scaffold

`apps/web` MUST be a Next.js App Router project with TypeScript, Tailwind, ESLint, no `src/` directory, and the `@/*` import alias; generator demo/boilerplate assets MUST be removed.

#### Scenario: Scaffold configured, demo assets removed

- GIVEN `apps/web`
- WHEN its config files are inspected
- THEN `next.config.ts`, `tsconfig.json` (with `@/*`), Tailwind config, and ESLint flat config exist
- AND no demo page, sample SVG, or boilerplate README from the generator remains

### Requirement: Clean + Screaming domain tree

Business logic MUST live under a sibling `domains/` tree, never under `app/`. Only `domains/menu/{domain,application,infrastructure,presentation}` MUST exist under `domains/`; no `orders`, `kitchen`, or `admin` folder (even empty) MAY exist under `domains/`. `apps/web/shared/` MUST exist and contain at least `lib/`. A `shared/ui/` folder MUST NOT be created until a component is actually shared across more than one domain — an empty or stub `ui/` directory MUST NOT be created merely to satisfy this requirement, since git cannot track an empty directory and a stub file would exist only to be tracked.

> **Amendment (2026-08-16)**: this requirement originally read `shared/{ui,lib}` MUST exist, matching the proposal's initial scope. `design.md`'s "Decision: `shared/ui/` is not created this slice" narrowed that scope before implementation landed: `PriceTag` and `SoldOutMark` are menu vocabulary, not generic cross-domain primitives, so they belong in `domains/menu/presentation/` instead, and git cannot track an empty `shared/ui/` directory without a noise-only stub file. The implementation followed that accepted design decision correctly; this requirement's wording was never updated to match, so a literal reading of the old text looked like an unmet requirement even though nothing was actually wrong. This amendment brings the text in line with the accepted design decision — it does not retroactively excuse a missed requirement, and the assertion below stays testable: a future `shared/ui/` folder is still expected once a second consumer needs a shared primitive.

#### Scenario: Domain tree matches convention

- GIVEN `apps/web/domains`
- WHEN its contents are listed
- THEN only `menu/` exists, containing `domain/`, `application/`, `infrastructure/`, `presentation/`
- AND `apps/web/shared` exists and contains `lib/`
- AND `apps/web/shared/ui/` does not exist unless a component is shared across more than one domain
- AND no `orders`, `kitchen`, or `admin` folder exists under `domains/`

### Requirement: app/ is a thin routing shell only

`app/` MUST contain only routing, layout, and composition files that import from `domains/menu/application`, `domains/menu/presentation`, or `shared/`. `app/` MUST NOT contain a `fetch` call, an HTTP client import, or a hand-written wire-format type declaration.

#### Scenario: No fetch or wire types in app/

- GIVEN every file under `apps/web/app`
- WHEN its source is inspected
- THEN no file calls `fetch`, imports an HTTP client, or declares a type matching the `/public/menu` JSON shape
- AND each route file imports only from `domains/menu/application`, `domains/menu/presentation`, or `shared/`

### Requirement: HTTP and wire types confined to infrastructure/

No `fetch` call, HTTP client import, or hand-written wire-format type (mirroring the `/public/menu` response) MAY appear anywhere under `domains/menu/` except inside `domains/menu/infrastructure/`.

#### Scenario: Wire types isolated to infrastructure

- GIVEN every file under `domains/menu/domain`, `domains/menu/application`, and `domains/menu/presentation`
- WHEN its source is inspected
- THEN none contains `fetch`, an HTTP client import, or a wire-format type declaration
- AND all such code exists only under `domains/menu/infrastructure`

### Requirement: domains/ never imports from app/

No file under `apps/web/domains` MAY import a module path under `apps/web/app`.

#### Scenario: One-directional dependency

- GIVEN every file under `domains/menu`
- WHEN its import statements are inspected
- THEN none references a path under `app/`

### Requirement: Backend base URL is configurable

The backend base URL used by `domains/menu/infrastructure` MUST be read from an environment variable, not hardcoded, and MUST be documented (e.g. `.env.example`).

#### Scenario: Base URL from environment

- GIVEN `domains/menu/infrastructure`'s fetch call
- WHEN its source is inspected
- THEN the backend base URL comes from `process.env`, not a literal string
- AND a documented example env file lists the variable

### Requirement: Documented local dev loop without Docker

Dev setup docs MUST describe starting `apps/api` locally via the SQLite `DATABASE_URL` override (not `docker compose up`, which is not runnable on this machine) alongside starting `apps/web`.

#### Scenario: Contributor starts both apps without Docker

- GIVEN a fresh clone with Node LTS 24 and pnpm installed
- WHEN a contributor follows the documented dev instructions
- THEN they start `apps/api` via the SQLite `DATABASE_URL` override and `apps/web` pointed at it, without needing Docker
