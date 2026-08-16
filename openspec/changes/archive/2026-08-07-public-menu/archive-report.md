# Archive Report: Public Menu (public-menu)

**Change**: public-menu
**Archived**: 2026-08-07
**Artifact store mode**: hybrid (both) — Engram topic `sdd/public-menu/archive-report` + OpenSpec filesystem
**Archived to**: `openspec/changes/archive/2026-08-07-public-menu/`

## Final State at Close

The change `public-menu` is FULLY implemented and verified. This is the terminal record of
the cycle; earlier snapshots (apply-progress, verify-report) describe the state when they
were written, not at close.

| Metric | Final value |
|--------|-------------|
| Implementation tasks | 14/14 complete (persisted tasks artifact; all `[x]`) |
| Requirements | 12/12 covered (7 menu-catalog + 5 public-menu) |
| Scenarios | 19/19 compliant (10 + 9) |
| Tests | 25/25 passing, 0 failed, 0 skipped (exit 0) |
| Verdict | PASS |
| CRITICAL findings | 0 |
| Warnings | 1 (pre-existing, informational) |
| Ruff lint / format | clean (exit 0) |

Sources ranked for final numbers: native review authority (`gentle-ai sdd-status` →
`taskProgress {total: 14, completed: 14, allComplete: true}`, `reviewGate.result: allow`,
`nextRecommended: archive`, `blockedReasons: []`), then the persisted tasks artifact
(14/14 `[x]`), then explicit final-state facts from the orchestrator launch prompt.

### Note on task count (reported, not silently resolved)

The `verify-report` (snapshot, obs #17) states "Tasks total 13" while listing tasks
1.1–4.4. The persisted tasks artifact and native `taskProgress` both enumerate 14 tasks
(1.1–1.3, 2.1–2.4, 3.1–3.3, 4.1–4.4) and all 14 are checked `[x]`. Per the Final-State
Authority hierarchy (native review + persisted tasks artifact outrank the verify-report
snapshot), the final task count is **14/14**. The "13" in verify-report is a
snapshot-time enumeration miscount and is not carried forward.

## Native Review Receipt Gate

- `gentle-ai sdd-status public-menu --json --instructions` → `reviewGate.result: allow`
  ("approved receipt exactly matches authoritative native state and the current
  repository"), `dependencies.archive: ready`, `blockedReasons: []`.
- A prior blocked appendix, Engram obs #19 ("sdd/public-menu/archive BLOCKED by native
  review gate (receipt missing)"), recorded `reviewGate.result: invalidated` at 19:41;
  it is STALE — the gate has since been satisfied (approved terminal receipt). Per the
  Final-State Authority (native review wins for delivery facts), this no longer blocks.
  On-disk OpenSpec review artifacts (reviews/transaction,ledger,receipt,gate-context.json)
  are not present in this repo; the native engine holds and validated the approved receipt.

## Task Completion Gate

Passed before any sync/move: `openspec/changes/public-menu/tasks.md` (now archived) has all
14 implementation tasks checked `[x]`, 0 unchecked. No stale-checkbox reconciliation was
required.

## Specs Synced (delta → main specs)

Baseline `openspec/specs/` was EMPTY (greenfield — proposal "Modified Capabilities: None").
No main spec existed for either domain, so both delta specs are FULL specs and were copied
directly (no ADDED/MODIFIED/REMOVED/RENAMED delta sections to apply):

| Domain | Action | Details |
|--------|--------|---------|
| menu-catalog | Created | `openspec/specs/menu-catalog/spec.md` — 7 requirements, 10 scenarios |
| public-menu | Created | `openspec/specs/public-menu/spec.md` — 5 requirements, 9 scenarios |

Verified byte-identical to the archived delta specs (SHA-256 match).

## Archive Contents

- proposal.md ✅
- design.md ✅
- exploration.md ✅ (retained — audit trail)
- specs/menu-catalog/spec.md ✅ (FULL delta)
- specs/public-menu/spec.md ✅ (FULL delta)
- tasks.md ✅ (14/14 tasks complete, 0 unchecked)
- verify-report.md ✅ (PASS, 0 CRITICAL)
- archive-report.md ✅ (this file)

Active `openspec/changes/` now contains only `archive/`.

## Implementation & Delivery

Branch `feat/public-menu` (stacked-to-main, `auto-chain` delivery strategy) contains both
slices as a local commit chain; **no GitHub PR exists yet** — PRs are local commits only,
archiving concerns the change artifacts, not GitHub:

- PR 1 (Slice A, tasks 1.1–3.3): `a9df6ba` scaffold, `e9a4b87` models, `657299b`
  endpoint+schemas, `8685468` seed.
- PR 2 (Slice B, Phase 4, tasks 4.1–4.4: Alembic): `c94d26e` alembic bootstrap, `f567dc4`
  initial migration + cycle test.

Strict TDD throughout (RED→GREEN, safety-net baselines 1/1→25/25). Core files:
`src/resthub/models/menu.py`, `schemas/menu.py`, `api/routes/menu.py`, `main.py` (modified),
`scripts/seed.py`, `tests/conftest.py`, `test_menu_models.py`, `test_public_menu.py`,
`test_alembic_cycle.py`, `alembic.ini`, `alembic/env.py`, `alembic/script.py.mako`,
`alembic/versions/b4e2a7c1d9f0_create_catalog_tables.py`. `core/db.py` untouched (session
override lives in conftest).

## Deviations from Design (documented at apply time, corroborated by verify coherence)

1. Pydantic v2 renders `Decimal` as string by default — added `@field_serializer` per
   schema class so JSON renders numeric (`30.0`) and `null`, as the spec pins.
2. Route dependency uses `Annotated[Session, Depends(get_session)]` (Ruff B008).
3. Repo pre-commit hook (`gga run`) required a minimal `AGENTS.md`.
4. apps/api scaffold committed first (`chore(api)` a9df6ba) for clean work-unit diffs.
5. The hand-written migration pins `sa.Numeric(10, 2)` because SQLModel metadata renders
   `Decimal` as `Numeric` without precision; model files left untouched (PR 1 boundary).
6. Alembic cycle test uses a disposable temp-file SQLite (not pure in-memory) so a separate
   inspector engine can verify migration effects.
7. After `downgrade base` an empty `alembic_version` table remains (standard Alembic);
   all 3 catalog tables dropped.

None of these block archive; all are recorded and covered by the passing suite.

## Non-blocking Follow-ups (recorded, do NOT block archive)

- Environment Python is 3.14.6 vs `.python-version` 3.13 drift (pre-existing, `>=3.13`
  satisfied; suite green on 3.14).
- StarletteDeprecationWarning (httpx vs httpx2 TestClient) — pre-existing, informational.
- No coverage tool (pytest-cov) — coverage skipped, not a failure.
- 3 minor SUGGESTIONs in verify-report (cosmetic `.mako` template, one boundary test
  without explicit assertion, model-vs-migration `Numeric` precision note).

## Engram Observation IDs (traceability)

| Artifact | Engram obs |
|----------|-----------|
| proposal | #5 |
| spec | #7 |
| design | #8 |
| tasks | #10 |
| apply-progress | #12 (obs #11 = apply preconditions) |
| verify-report | #17 (#18 = verify discovery) |
| archive blocked (STALE — superseded by this report) | #19 |
| archive-report | this report |

## Verdict

Archive complete. The change was planned, implemented (strict TDD, 14/14 tasks), verified
(PASS, 0 CRITICAL, 19/19 scenarios, 12/12 requirements, 25/25 tests), delta specs synced
into the baseline `openspec/specs/`, and the change folder moved to the audit archive.
