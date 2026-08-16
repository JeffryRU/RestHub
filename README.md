# RestHub

Restaurant platform: public menu, waiter ordering with real-time kitchen updates, and admin management.

## Architecture

Monorepo with a clear front/back boundary speaking one OpenAPI contract.

- **`apps/api`** — backend: FastAPI + SQLModel + Alembic · PostgreSQL · Python 3.14 (UV)
- **`apps/web`** — frontend: Next.js (App Router) + TypeScript + Tailwind (planned)

Real-time kitchen/waiter updates ride on WebSockets (see backend roadmap).

## Stack decisions

- **Python 3.14** managed by **UV** (`.python-version`)
- **Node LTS 24** for the web app
- **FastAPI + SQLModel (SQLAlchemy + Pydantic) + Alembic**
- **Ruff** (lint + format) on the backend
- **Docker Compose** for PostgreSQL + Redis local dev

See `apps/api/README.md` for backend setup. Web scaffolding lands next.

## Getting started (backend)

```bash
docker compose up -d        # Postgres + Redis
cd apps/api
uv sync
uv run uvicorn resthub.main:app --reload
```
