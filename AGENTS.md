# Code Review Rules

## General
- Use Conventional Commits (e.g. `feat(menu): ...`, `fix(api): ...`).
- Never add AI attribution (no "Co-Authored-By" / "Generated with" lines) to commits.
- Generated technical artifacts default to English.

## TypeScript / React (apps/web)
- Use const/let, never var.
- Prefer functional components and named exports.
- No `any` types; prefer explicit/typed interfaces.

## Python (apps/api)
- Follow the Ruff config in `apps/api/pyproject.toml` (line-length 120, double quotes).
- Use type hints; prefer modern syntax (`list[...]`, `X | None`).
- Format with `uv run ruff format .` before linting with `uv run ruff check .`.
- Keep routers per-resource under `src/resthub/api/routes/`; use the application factory pattern.
- Write tests with pytest under `apps/api/tests/`; run from `apps/api` with `uv run pytest`.
