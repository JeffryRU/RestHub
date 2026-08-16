import { defineConfig, devices } from "@playwright/test";

/**
 * `/menu` is an async Server Component that fetches a live `GET
 * /public/menu` from `apps/api` (see `shared/lib/env.ts`) at render time, so
 * these tests need a real backend reachable at `API_BASE_URL`.
 *
 * `webServer` here starts only the Next.js dev server: the same toolchain
 * (pnpm/Node) this test runner already uses, so it is genuinely
 * self-contained and reproducible. The backend is a separate Python/uv
 * process this config does not orchestrate — start it first, exactly as
 * documented in `apps/web/README.md`'s "Local dev loop (no Docker)"
 * section (NOT the repo-root `README.md`, which does not cover this):
 *
 *   cd apps/api
 *   DATABASE_URL="sqlite:///<absolute-path>/mvp.db" uv run alembic upgrade head
 *   DATABASE_URL="sqlite:///<absolute-path>/mvp.db" uv run python -m scripts.seed
 *   DATABASE_URL="sqlite:///<absolute-path>/mvp.db" uv run uvicorn resthub.main:app --port 8000
 *
 * A CI pipeline for this suite must run those three commands (or provision
 * an equivalent migrated+seeded backend) before `pnpm --filter @resthub/web
 * test:e2e`.
 */
export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  reporter: "list",
  use: {
    baseURL: "http://127.0.0.1:3100",
    trace: "on-first-retry",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    command: "pnpm dev --port 3100",
    url: "http://127.0.0.1:3100/menu",
    reuseExistingServer: !process.env.CI,
    timeout: 60_000,
  },
});
