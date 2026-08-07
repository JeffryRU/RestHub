# RestHub API

Backend for the RestHub restaurant platform: FastAPI + SQLModel + Alembic, managed by [UV](https://docs.astral.sh/uv/).

## Stack

- **Python 3.13** (managed by UV — see `.python-version` in the repo root)
- **FastAPI** + **Pydantic v2 / pydantic-settings**
- **SQLModel** (SQLAlchemy + Pydantic) + **Alembic** migrations
- **PostgreSQL** + **Redis** via Docker Compose (see root `docker-compose.yml`)

## Project layout

```
apps/api/
  pyproject.toml        # deps, dev group, Ruff config
  src/resthub/
    main.py             # application factory + app instance
    core/
      config.py         # pydantic-settings
      db.py             # engine + session dependency
    api/routes/         # HTTP routers (per resource)
  tests/                # pytest suite
```

## Getting started

```bash
cd apps/api
uv sync                 # create .venv + install deps
uv run ruff format .    # format
uv run ruff check .     # lint
uv run pytest           # tests
uv run uvicorn resthub.main:app --reload   # run dev server (http://127.0.0.1:8000)
```

OpenAPI docs are served at `http://127.0.0.1:8000/docs`.

## Environment variables

All values are optional in development; these are the defaults. Copy the
template below into a local `.env` file (the API reads `.env`), or configure
them through your deployment environment.

```bash
# config.example.env -> copy to .env
ENVIRONMENT=development
DATABASE_URL=postgresql+psycopg://postgres:postgres@localhost:5432/resthub
CORS_ORIGINS=["http://localhost:3000"]
```

> There is no `.env` file in the repository and it is git-ignored. Tasker
> secrets (real credentials) belong in your local `.env` or the deployment
> secret store — never commit them.

### Variables

| Variable | Default | Purpose |
|---|---|---|
| `ENVIRONMENT` | `development` | Runtime environment label |
| `DATABASE_URL` | `postgresql+psycopg://postgres:postgres@localhost:5432/resthub` | SQLAlchemy async-compatible DSN |
| `CORS_ORIGINS` | `["http://localhost:3000"]` | Allowed origins for the web client (JSON list) |
