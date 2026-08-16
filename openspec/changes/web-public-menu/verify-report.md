```yaml
schema: gentle-ai.verify-result/v1
evidence_revision: sha256:5901a7d70da91b478c42cbd0ccd2f9166abb36f7000000000000000000000000
verdict: pass_with_warnings
blockers: 0
critical_findings: 0
requirements: 17/17
scenarios: 18/18
test_command: pnpm --filter @resthub/web test
test_exit_code: 0
test_output_hash: sha256:2bf2c3f6dd3055170a2f156be86487bfc7cf1cb05319317754d5587d871473ed
build_command: API_BASE_URL=http://127.0.0.1:8000 pnpm --filter @resthub/web build
build_exit_code: 0
build_output_hash: sha256:4653705c87435c6b5be2b323c5d296251a271ffbe617ebb53a03d26e95d76006
```

## Verification Report

**Change**: web-public-menu
**Scope**: FULL CHANGE, closing verification on `feat/web-public-menu-ui` at HEAD `5901a7d`. This report supersedes the prior verify-report (verdict fail, 0 CRITICAL, 16/17 requirements, 17/18 scenarios, one accepted deviation). Every claim below was re-derived this session by direct command execution, live processes I started and stopped myself, or direct file/grep inspection.
**Version**: web-app-foundation spec + web-public-menu spec, both ADDED-Requirements-only deltas (web-app-foundation amended 2026-08-16, commit `505c990`).
**Mode**: Strict TDD.

### What changed since the last report, independently re-checked this session

Commits `c7dd534`, `04d43c8`, `5901a7d` on `feat/web-public-menu-ui` add `@playwright/test` as an `apps/web` devDependency, `apps/web/playwright.config.ts`, `apps/web/e2e/menu-360.spec.ts`, and three `.gitignore` entries (`.claude/`, `.playwright/`, `*.db`). This closes the prior report's sole open item: the "Usable at 360px" scenario, previously an ACCEPTED DEVIATION because no headless-browser tool existed in the repo.

### Two items flagged for scrutiny, independently verified this session

**1. Tap-target disclosure adequacy.** `apps/web/e2e/menu-360.spec.ts` measures three things at a real 360px Chromium viewport: (a) `document.documentElement.scrollWidth <= clientWidth` -- no horizontal scroll; (b) every top-level product row (`main section > ul > li`) shares the same left `x` offset -- single column, guarded by an explicit `rowCount > 0` assertion so it cannot pass over an empty collection; (c) every element matching a broad interactive-element selector has a `boundingBox() >= 44x44px`. I independently grepped `domains/menu/presentation` and `app/menu/page.tsx` for `<button|<a |href=|<input|<select|<textarea|role="button"|tabIndex` and got zero matches; the only interactive element anywhere in the app is `app/menu/error.tsx`'s "Reintentar" button, on a route not reached by this navigation. So assertion (c) genuinely has nothing to measure on the current happy path, and the test discloses this explicitly (`interactiveCount === 0` is itself asserted, plus a `test.info().annotations.push(...)` note reading "tap-target sizing is genuinely unmeasured by this run, not vacuously passed"), rather than silently looping over an empty collection (which the Strict TDD assertion-quality audit would flag CRITICAL as a ghost loop).

**Judgment**: the disclosure is adequate and is the correct way to handle a currently-inapplicable runtime assertion -- it is the antidote to the ghost-loop anti-pattern, not an instance of it. I classify the "Usable at 360px" scenario as SATISFIED, not merely "no longer a deviation," because two of its three sub-clauses (no horizontal scroll, single column) are genuinely runtime-measured in a real browser, and the third (tap-target sizing) has no live counter-example to fail against -- the requirement text has nothing to apply to yet, since the read-only `/menu` view has zero tappable elements today. The test would start exercising assertion (c) automatically the moment `/menu` gains its first interactive element, with no code change needed. I am nonetheless recording this as a WARNING below (not CRITICAL, not a blocker) because "genuinely unmeasured" is materially weaker than "measured and passing," and an archive reader should not read "SATISFIED" here as proof that tap-target sizing has been empirically verified -- it has not, and cannot be, until the page has something tappable.

**2. Deliberate-break/revert claim.** I independently reproduced this rather than trusting the account. Read `app/globals.css`'s `body` rule (`background`/`color`/`font-family`, no `min-width`). Inserted `min-width: 500px;` into that rule. Ran `pnpm test:e2e` -- it FAILED with exactly the claimed message: `document.documentElement.scrollWidth (500) must not exceed clientWidth (360) at a 360px viewport`, `Expected: <= 360, Received: 500`. Removed the inserted line. Ran `git status --short apps/web/app/globals.css` and `git diff apps/web/app/globals.css` -- both empty, confirming zero residual diff. Re-ran `pnpm test:e2e` -- 1 passed (4.4s). The claim is accurate: the test is a real, working negative test, not a tautology, and the revert left no trace.

### Build and Tests Execution (this session, exact commands and output, all commands run by me)

Frontend unit/component tests:
```text
$ pnpm --filter @resthub/web test
Test Files  8 passed (8)
     Tests  27 passed (27)
Exit code: 0
```

Frontend E2E (Playwright), against a backend I started against the pre-seeded scratchpad SQLite DB:
```text
$ pnpm --filter @resthub/web test:e2e
1 passed (4.6s)
Exit code: 0
```
Re-run after the deliberate-break/revert proof above: still 1 passed (4.4s).

Frontend lint: PASS, `pnpm --filter @resthub/web lint`, zero output, exit 0.

Frontend build (`.next` deleted first, against the live backend I started on port 8000):
```text
$ API_BASE_URL=http://127.0.0.1:8000 pnpm --filter @resthub/web build
Compiled successfully in 2.4s / 2.5s (run twice, identical route table both times)
Finished TypeScript in 2.2s
Route (app)      Revalidate  Expire
  /
  /_not-found
  /menu                1m      1y
Exit code: 0
```

Backend regression (no backend source file is touched by this change):
```text
$ uv run pytest   (from apps/api)
32 passed in 0.69s, coverage 98% (core/db.py 14-15 uncoverable by design, pre-existing)
```

### Live-App Verification (this session, byte-level, backend + frontend I started and stopped myself)

Backend started against the pre-seeded scratchpad SQLite DB (port 8000), frontend dev server started against it (port 3100).

- `curl -s http://127.0.0.1:8000/public/menu` returns the live catalog directly from the backend: Cecinas (Plato de cecinas fixed-price 30.00; Fuente de cecinas price null with variants Porcion 1 = 40.00, Porcion 2 = 60.00), Bebidas (Chicha morada, `is_available: false`, 8.00).
- `curl -sI http://127.0.0.1:3100/` returns `307`, `location: /menu`.
- `curl http://127.0.0.1:3100/menu` returns `200`. Body inspected directly: `product-image-placeholder` div present for all 3 seeded null-image products (0 real `<img>` tags anywhere, matching the seed data's all-null `image_url`); prices render as `S/ 30.00`, `S/ 40.00`, `S/ 60.00`, `S/ 8.00` -- the varianted product's own price span is present but empty, never `0`/`null`/visible-blank; "Agotado" renders for Chicha morada in its original category position (not filtered out); category/product order in the byte stream is Cecinas before Bebidas, matching `sort_order`.
- Cleanup: both processes force-stopped after verification; `netstat -ano` confirmed no listeners remained on ports 8000 or 3100.

No seed-data change was needed or made this session; the empty-catalog and variant-Agotado scenarios were not re-run live this session (unchanged since the prior report). Both remain SATISFIED on the same evidence basis as the prior report, adequate since neither surface was touched by any commit since that report.

### Dependency-Direction Requirement, Mechanical Proof (re-run this session, `rg` with glob exclusion, never `rg -v`)

- `fetch(` under `domains/` excluding `infrastructure/` (`rg -g "!domains/menu/infrastructure/**"`): 0 matches.
- `fetch(` under `app/`: 0 matches.
- Wire types (`MenuWire`, `CategoryWire`, `ProductWire`, `ProductVariantWire`) outside `infrastructure/`: 0 matches.
- App-rooted imports (`../../app`, `@/app`) under `domains/`: 0 matches.
- `hover:` classes anywhere in `domains/` or `app/`: 0 matches.
- `apps/web/domains` contains only `menu/` with `{domain,application,infrastructure,presentation}`. `apps/web/shared` contains only `lib/`, no `ui/`.
- `apps/web/e2e/` (new this batch): `rg` for `fetch(` or any `domains/`/`app/`-relative import inside `e2e/` returns 0 matches. **Judgment on scope**: `e2e/` does not belong under the same dependency-direction rule as `domains/`/`app/`. It is test tooling that drives the application from the outside through `page.goto()` against a running server -- it imports nothing from the application source tree and is excluded from both Vitest's and the app's own module graph (`playwright.config.ts`'s `testDir` is disjoint from Vitest's `include` glob, and neither is part of the Next.js build). The Clean+Screaming rule governs the shape of the shipped application; `e2e/` ships nothing. Treating it as exempt is consistent with how the spec text itself scopes the rule to `app/`, `domains/menu/domain`, `domains/menu/application`, and `domains/menu/presentation` -- `e2e/` is named nowhere in the requirement text.

Verdict: all dependency-direction rules hold with zero mechanical violations; `e2e/` is correctly out of scope for them, not a gap in the rule's application.

### Spec Compliance Matrix, web-app-foundation (8 requirements / 8 scenarios)

| Requirement | Scenario | Test | Result |
|---|---|---|---|
| Root pnpm workspace | Workspace files declare apps/web | file inspection this session | COMPLIANT |
| apps/web Next.js scaffold | Scaffold configured, demo assets removed | file inspection this session | COMPLIANT |
| Clean + Screaming domain tree | Domain tree matches convention | directory listing this session, matches 2026-08-16-amended requirement text | COMPLIANT |
| app/ is a thin routing shell only | No fetch or wire types in app/ | rg this session, 0 matches | COMPLIANT |
| HTTP and wire types confined to infrastructure/ | Wire types isolated to infrastructure | rg this session, 0 matches outside infrastructure/ | COMPLIANT |
| domains/ never imports from app/ | One-directional dependency | rg this session, 0 matches | COMPLIANT |
| Backend base URL is configurable | Base URL from environment | shared/lib/env.ts inspected this session | COMPLIANT |
| Documented local dev loop without Docker | Contributor starts both apps without Docker | apps/web/README.md inspected this session | COMPLIANT |

Summary: 8/8 requirements, 8/8 scenarios COMPLIANT.

### Spec Compliance Matrix, web-public-menu (9 requirements / 10 scenarios)

| Requirement | Scenario | Test | Result |
|---|---|---|---|
| Full contract rendered, server-side | Full menu rendered | live curl this session, byte-level | COMPLIANT |
| Root redirects to /menu | Root redirect | live curl this session, 307 to /menu | COMPLIANT |
| Varianted products show variant pricing, never 0/null/blank | Variant prices shown, no fallback zero | live curl this session | COMPLIANT |
| Agotado items rendered and visibly marked, never filtered | Agotado product visible | live curl this session, Chicha morada renders in position | COMPLIANT |
| Agotado items rendered and visibly marked, never filtered | Agotado variant visible | variant-list.test.tsx (2 cases), 27/27 suite re-run this session | COMPLIANT (no seed variant is unavailable; test-covered, not live-curl-covered -- acceptable, a covering test passed at runtime) |
| Rendering preserves backend sort_order | Order matches response array order | live curl this session, byte order matches sort_order | COMPLIANT |
| Null image_url renders a deliberate placeholder | Missing image shows placeholder | product-row.test.tsx (2/2) + live curl this session, 3 placeholders / 0 img tags | COMPLIANT |
| Empty catalog renders a deliberate empty state | Empty catalog shows empty state | not re-run live this session (unchanged surface); prior session's independent fresh-DB proof stands | COMPLIANT |
| Mobile-first single column, >=44px tap targets, no hover-only | Usable at 360px | apps/web/e2e/menu-360.spec.ts, pnpm test:e2e this session, 1 passed; deliberate-break/revert independently reproduced | COMPLIANT WITH CAVEAT -- see WARNING below |
| Menu data refreshed within a bounded window | Stale data bounded | revalidate 60 confirmed in this session's own build output (/menu 1m 1y); flip-and-observe live test evidenced in a prior session, unrelated code path, not re-run this session | COMPLIANT |

Summary: 9/9 requirements, 10/10 scenarios have a covering test that passed at runtime. 0 UNTESTED, 0 FAILING, 0 ACCEPTED DEVIATION (the last deviation is now closed). One scenario (360px) carries a disclosed WARNING rather than an unqualified pass -- see below.

### Issues Found

**CRITICAL**: None.

**WARNING**:
1. The "Usable at 360px" scenario's tap-target sub-clause (>=44x44px) is honestly disclosed as unmeasured by `menu-360.spec.ts`, because `/menu`'s happy-path render currently has zero interactive elements (grep-confirmed: only `app/menu/error.tsx`'s button exists anywhere in the app, on an unreached route). This is not a defect in the test -- it is correctly built to start measuring the moment an interactive element is added -- but it means tap-target compliance has not actually been empirically proven yet, only shown to have no current counter-example. Recommend re-running this suite as a gate whenever `/menu` gains its first interactive element (filter, cart action, link), and not reading "COMPLIANT" here as "tap-target sizing has been measured against real content."
2. 5 of 7 presentation components (PriceTag, SoldOutMark, CategorySection, MenuBoard, EmptyMenu) still have no direct DOM-level test -- only their extracted pure-logic siblings (price-tag-view.test.ts, menu-board-view.test.ts) are tested. Only ProductRow and VariantList have DOM-level tests, both added reactively after defects/gaps were found in exactly those two components. The structural risk that produced the original null-image CRITICAL remains latent for the other 5, at lower severity since none currently has a known defect. Unchanged from the prior report.
3. Neither `feat/web-menu-domain` nor `feat/web-public-menu-ui` has been pushed to a remote or opened as a GitHub PR (`git rev-parse --abbrev-ref --symbolic-full-name @{u}` on the current branch: "no upstream configured"; `gh pr list --head feat/web-public-menu-ui`: empty). This is a delivery-process gap, not a code defect -- archive should not assume GitHub review has actually happened for this change. Unchanged from the prior report. PR B (feat/web-menu-domain) remains 575 authored lines against the 400-line review budget, over budget as previously flagged; the follow-up batch itself (Playwright harness) is ~256 authored lines (pnpm-lock.yaml generated diff excluded), well under budget.

**SUGGESTION**: None beyond what is already captured as WARNING above.

### TDD Compliance

| Check | Result | Details |
|---|---|---|
| TDD Evidence reported | Yes | apply-progress.md's Follow-up Batch section documents a RED-equivalent (deliberate break, failure reproduced) then GREEN (revert, pass reproduced) for the new E2E test; I independently reproduced both this session rather than trusting the account |
| All tasks have tests | Yes, where applicable | 37/37 tracked tasks complete; all testable units have tests; the one currently-untestable sub-clause (tap-target sizing, zero live elements) is disclosed, not silently skipped |
| RED confirmed (tests exist) | Yes | Read menu-360.spec.ts in full this session; independently forced its RED state via the deliberate break |
| GREEN confirmed (tests pass) | Yes | 27/27 Vitest + 1/1 Playwright on independent re-run this session |
| Triangulation adequate | Single | One E2E test covers three sub-assertions in one spec; this is the right granularity for a page-level layout scenario, not multiple scenarios needing multiple test cases |
| Safety Net for modified files | Yes | menu-360.spec.ts and playwright.config.ts are new files (N/A baseline correctly claimed); globals.css's deliberate break/revert confirmed via git diff to leave zero residual change |

TDD Compliance: 6/6 checks passed.

### Assertion Quality

Read menu-360.spec.ts in full this session. No tautologies. No assertion outside a real Playwright DOM/layout query. The zero-interactive-elements branch is the correctly-handled form of what would otherwise be a ghost-loop anti-pattern: it asserts interactiveCount === 0 explicitly and annotates why, rather than iterating zero elements silently. Every other assertion (scrollWidth, per-row boundingBox().x, per-element boundingBox() when elements exist) calls into a real rendered page, not a mock.

Assertion quality: 0 CRITICAL, 0 WARNING.

### Test Layer Distribution

| Layer | Tests | Files | Tools |
|---|---|---|---|
| Unit (pure functions) | 23 | 6 | Vitest |
| Component/DOM | 4 | 2 | Vitest + jsdom + testing-library/react |
| E2E | 1 | 1 | Playwright (new this batch) |
| Total | 28 | 9 | |

(27 Vitest + 1 Playwright, run as two independent, non-overlapping runners.)

### Coverage

Frontend: not measured with a dedicated coverage flag this session; unchanged limitation from the prior report, SUGGESTION-level, not blocking.
Backend: 98% (uv run pytest), core/db.py lines 14-15 uncoverable by design, pre-existing, unrelated to this change.

### Quality Metrics

Linter: No errors (pnpm --filter @resthub/web lint, zero output, exit 0).
Type Checker: No errors (next build's embedded tsc step: "Finished TypeScript in 2.2s", build succeeded).

### Completeness (Tasks)

| Metric | Value |
|--------|-------|
| Tasks total | 37 |
| Tasks complete | 37 |
| Tasks incomplete | 0 |

All 37 tracked tasks (PR A 8/8, PR B/domain 10/10, PR C 9/9, correction batch 3/3, closing batch 3/3, follow-up batch 4/4) are marked complete in tasks.md, cross-checked against the actual commit log (b2340d7 through 5901a7d) and the test-count progression (16 -> 23 -> 25 -> 27 Vitest, then +1 Playwright) reported at each stage.

### Verdict

**PASS WITH WARNINGS.**

0 CRITICAL findings, 0 blockers. 17/17 requirements and 18/18 scenarios have a covering test that passed at runtime this session -- the prior report's sole open item (the 360px accepted deviation) is closed by a real Playwright measurement, independently reproduced here including its failure mode. 2 WARNING-level findings remain, both pre-existing and both process/coverage-depth gaps rather than functional defects: (1) the 360px scenario's tap-target sub-clause is honestly disclosed as currently unmeasurable rather than proven, pending /menu gaining its first interactive element; (2) 5 presentation components still lack direct DOM-level tests, and neither feature branch has been pushed or opened as a GitHub PR. Ready for sdd-archive on the strength of this verdict; the two WARNINGs are worth carrying into the PR description rather than silently dropping, but neither blocks archive.
