# @resthub/web

Public-facing menu app. Next.js App Router, TypeScript, Tailwind v4, no client
JavaScript for menu content — `/menu` is an async Server Component that reads
`GET /public/menu` from `apps/api`.

## Local dev loop (no Docker)

Docker is not installed on this machine, so `apps/api` runs against SQLite
via a `DATABASE_URL` override instead of the Postgres compose stack.

1. Start the backend, from `apps/api`:

   ```bash
   DATABASE_URL="sqlite:///<absolute-path>/mvp.db" uv run alembic upgrade head
   DATABASE_URL="sqlite:///<absolute-path>/mvp.db" uv run python -m scripts.seed
   DATABASE_URL="sqlite:///<absolute-path>/mvp.db" uv run uvicorn resthub.main:app --port 8000
   ```

2. Start the web app, from the repo root:

   ```bash
   pnpm install
   pnpm dev:web
   ```

3. Open `http://localhost:3000` (redirects to `/menu`).

`apps/web/.env.local` may override `API_BASE_URL` (see `.env.example`); the
development default already points at `http://127.0.0.1:8000` — **not**
`localhost`, because Node resolves `localhost` to IPv6 `::1` before IPv4
while uvicorn binds IPv4 by default, which looks like a dead backend.

## Commands (from repo root)

| Command | Does |
|---|---|
| `pnpm dev:web` | Start the Next.js dev server (Turbopack) |
| `pnpm build:web` | Production build |
| `pnpm lint:web` | ESLint |
| `pnpm test:web` | Vitest — domain + infrastructure unit tests only |

## Architecture

Clean + Screaming layers under `apps/web`:

- `app/` — routing shell only. No `fetch`, no HTTP client, no wire-format
  type. Imports only from `domains/menu/application`,
  `domains/menu/presentation`, or `shared/`.
- `domains/menu/domain` — pure types and pricing formatting, no framework.
- `domains/menu/application` — the `get-public-menu` use case.
- `domains/menu/infrastructure` — the only place `fetch`, wire types, and
  the backend base URL may appear.
- `domains/menu/presentation` — the menu's own React components.
- `shared/lib` — cross-cutting helpers (`env.ts`).
