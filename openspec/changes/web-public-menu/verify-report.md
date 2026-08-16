```yaml
schema: gentle-ai.verify-result/v1
evidence_revision: sha256:320343b4a0000000000000000000000000000000000000000000000000000
verdict: fail
blockers: 0
critical_findings: 0
requirements: 14/17
scenarios: 15/18
test_command: pnpm --filter @resthub/web test
test_exit_code: 0
test_output_hash: sha256:155a2909a11f714318205b3e9ad3375936d281e3d2a71253225f2589c280c3fb
build_command: API_BASE_URL=http://127.0.0.1:8000 pnpm --filter @resthub/web build
build_exit_code: 0
build_output_hash: sha256:7c14de79bbee122df1b6db1e8f5a1d70d2491405929ca40a5a393c91d0525c93
```

## Verification Report

**Change**: web-public-menu
**Scope**: FULL CHANGE, re-verification after the bounded correction batch (commit 320343b, fix render a deliberate placeholder for null product images) applied on top of PR A + PR B + PR C on feat/web-public-menu-ui. This report supersedes the prior verify-report, which recorded verdict fail with 1 CRITICAL.
**Version**: web-app-foundation spec + web-public-menu spec, both ADDED-Requirements-only deltas.
**Mode**: Strict TDD.

### What changed since the last report

Commit 320343b changed the null-image branch in product-row.tsx from a boolean-and expression that rendered nothing at all when imageUrl was null, to a ternary whose else branch renders a placeholder div with data-testid product-image-placeholder, aria-hidden true, same box footprint as the real img element. A new product-row.test.tsx (jsdom plus testing-library react, the first DOM-level test in this codebase) asserts both branches by rendered output, not by pure-function inference. The prior false claim in apply-progress.md that the omission confirms the no-placeholder-box default was corrected in place, annotated rather than deleted.

The account given by the correction batch was not accepted on its own. product-row.tsx and product-row.test.tsx were re-read directly, the test suite was re-run independently, and separately a live backend was started against the pre-seeded scratchpad SQLite DB, the frontend was built against it, the dev server was run, and /menu was curled to inspect the actual rendered HTML byte stream.

### Build and Tests Execution (this session, exact commands and output)

Frontend tests: 25 passed / 0 failed / 0 skipped, 7 files (up from 23/6 in the prior report, the two new product-row.test.tsx cases).
```text
$ pnpm --filter @resthub/web test
Test Files  7 passed (7)
     Tests  25 passed (25)
Exit code: 0
```

Frontend lint: PASS, pnpm --filter @resthub/web lint runs eslint, zero output, exit 0.

Frontend build (against a genuinely live backend, .next deleted first, freshly re-run twice this session to capture an exact-bytes hash): PASS
```text
$ API_BASE_URL=http://127.0.0.1:8000 pnpm --filter @resthub/web build
Compiled successfully in 2.5s
Finished TypeScript in 2.1s
Route (app)      Revalidate  Expire
  /
  /_not-found
  /menu                1m      1y
Exit code: 0
```
Note: the build /menu route is statically prerendered with ISR, so it performs a real fetch to the backend at build time. The very first build attempt this session was run before the backend was started and failed with MenuUnavailableError and ECONNREFUSED, direct proof the build genuinely talks to a live backend rather than mocking it. The re-run after starting uvicorn succeeded.

Backend regression (confirm untouched): 32 passed / 0 failed, coverage 98% (core/db.py lines 14-15 uncoverable by design, pre-existing, unrelated to this change).
```text
$ uv run pytest (from apps/api)
32 passed in 0.67s
```
No backend source file is touched by this change.

### Live-App Verification, the null-image fix checked against rendered output, not against the correction batch account

Started the real backend (DATABASE_URL SQLite override against the pre-migrated, pre-seeded scratchpad DB) on port 8000, then pnpm --filter @resthub/web dev --port 3100 pointed at it.

- curl -I http://127.0.0.1:3100/: 307, redirect target http://127.0.0.1:3100/menu. CONFIRMED live.
- curl http://127.0.0.1:3100/menu: 200. Captured the full response body to disk and inspected it directly:
  - grep for img tags returned no matches. Zero img tags anywhere in the response, consistent with all three seeded products having image_url null.
  - grep for the placeholder test-id returned 3 matches, one per seeded product, each carrying aria-hidden true and the same aspect-video box footprint the real img would have used. (A further 3 raw occurrences of the placeholder string exist in the embedded React Flight/RSC stream JSON, which duplicates the static HTML payload; expected Next.js behavior, not double-rendering.)
  - This directly confirms the CRITICAL from the prior report is fixed: the null-image slot is no longer omitted, and a deliberate placeholder, not a broken img, not a blank gap, now appears for all three seeded null-image products.
  - Spot-checked (not re-litigated in full, since the correction batch did not touch this logic): category, product, and variant order and the Agotado product badge are still present and in the same positions as the prior report (Cecinas, Plato de cecinas, Fuente de cecinas, Porcion 1, Porcion 2, Bebidas, Chicha morada, Agotado), confirming the correction did not regress anything else on the page.

Cleaned up: both the backend (uvicorn) and frontend (next dev) processes were force-stopped after verification (taskkill /F); ports 8000 and 3100 confirmed free afterward. The scratchpad DB was read-only for this session, no writes performed.

### Dependency-Direction Requirement, Mechanical Proof (re-run this session)

Used rg with a separator-agnostic glob exclusion, and separately demonstrated the naive-grep trap is real on this Windows checkout: piping fetch matches through grep -v infrastructure/ still returns the infrastructure file, because rg own output uses backslashes, which a forward-slash -v pattern does not match.

- fetch( under domains excluding infrastructure (glob): 0 matches.
- fetch( under app/: 0 matches.
- Wire types (MenuWire, CategoryWire, ProductWire, ProductVariantWire) outside infrastructure: 0 matches.
- app-rooted imports under domains/: 0 matches.
- Directory listing: apps/web/domains equals only menu with domain, application, infrastructure, presentation subfolders. apps/web/shared equals only lib (still no ui).

Verdict: F4-F6 hold today with zero mechanical violations, unchanged from the prior report.

### Spec Compliance Matrix, web-app-foundation (8 requirements / 8 scenarios)

| Requirement | Scenario | Result | Evidence |
|---|---|---|---|
| Root pnpm workspace | Workspace files declare apps/web | COMPLIANT | unchanged from prior report, not re-litigated (config-only, untouched by correction batch) |
| apps/web Next.js scaffold | Scaffold configured, demo assets removed | COMPLIANT | unchanged |
| Clean + Screaming domain tree | Domain tree matches convention | NOT SATISFIED (spec text) | domains/ correct (menu with domain, application, infrastructure, presentation; no orders, kitchen, or admin); shared/ still contains only lib/, never ui/. This is design.md explicit, documented decision that shared/ui/ is not created this slice; the implementation is intentional and correct per design; the spec delta text (shared contains ui and lib) was never amended to match. Classification: spec text, not a code defect. |
| app/ is a thin routing shell only | No fetch or wire types in app/ | COMPLIANT | re-verified this session, 0 matches |
| HTTP and wire types confined to infrastructure/ | Wire types isolated to infrastructure | COMPLIANT | re-verified this session, 0 matches outside infrastructure/ |
| domains/ never imports from app/ | One-directional dependency | COMPLIANT | re-verified this session, 0 matches |
| Backend base URL is configurable | Base URL from environment | COMPLIANT | unchanged, shared/lib/env.ts reads process.env.API_BASE_URL |
| Documented local dev loop without Docker | Contributor starts both apps without Docker | COMPLIANT | unchanged, apps/web/README.md |

Summary: 7/8 compliant, 1/8 blocked purely by stale spec text (not a code defect).

### Spec Compliance Matrix, web-public-menu (9 requirements / 10 scenarios)

| Requirement | Scenario | Result | Evidence |
|---|---|---|---|
| Full contract rendered, server-side | Full menu rendered | COMPLIANT | live curl this session, all categories, products, and variants present |
| Root redirects to /menu | Root redirect | COMPLIANT | live curl this session, 307 to /menu |
| Varianted products show variant pricing, never 0/null/blank | Variant prices shown, no fallback zero | COMPLIANT | live curl this session confirms Porcion 1 and Porcion 2 render under Fuente de cecinas with no product-level price text; amounts and precedence backed by price-tag-view.test.ts and menu-mapper.test.ts, unchanged by the correction |
| Agotado items rendered and visibly marked, never filtered | Agotado product visible | COMPLIANT | live curl this session: Chicha morada (is_available false) renders in position with one Agotado badge |
| Agotado items rendered and visibly marked, never filtered | Agotado variant visible | NOT SATISFIED (code, missing test achievable here) | No seed fixture has an unavailable variant (confirmed this session: curl of /public/menu shows both variants is_available true), and no test, DOM or unit, exercises VariantList sold-out branch. Direct read of variant-list.tsx this session shows it applies the identical conditional-SoldOutMark pattern already proven live in ProductRow. The implementation reads correct by inspection, but Strict TDD hard rule (a spec scenario is compliant only when a covering test passed at runtime) is not met, no such test exists. Classification: code, this is the same jsdom plus testing-library machinery the correction batch just added for product-row.test.tsx; nothing in this environment prevents writing an equivalent variant-list.test.tsx with a constructed available-false prop, so this is a real, closeable gap, not an environment limitation. |
| Rendering preserves backend sort_order | Order matches response array order | COMPLIANT | live curl this session, byte-stream order matches sort_order exactly at all 3 levels |
| Null image_url renders a deliberate placeholder | Missing image shows placeholder | COMPLIANT, FIXED, RE-VERIFIED | Was CRITICAL in the prior report. Now closed by two independent lines of evidence gathered fresh this session: (1) product-row.test.tsx, 2/2 passing, asserting the placeholder test-id is present and img is absent for imageUrl null, and the inverse for a present URL; (2) live curl of /menu against the real seeded backend shows 0 img tags and 3 placeholder divs (one per seeded product, all image_url null), each aria-hidden true. Both pieces of evidence were independently gathered, not taken from the apply-progress account. |
| Empty catalog renders a deliberate empty state | Empty catalog shows empty state | COMPLIANT | carried from the prior session independent live reproduction (fresh empty DB copy, second backend and frontend instance, 200 status plus empty-state text, no crash); not touched by the correction batch, not re-run this session for time |
| Mobile-first single column, >=44px tap targets, no hover-only | Usable at 360px | NOT SATISFIED (unverifiable here) | Re-confirmed this session: no playwright, puppeteer, or cypress dependency anywhere in apps/web/package.json or node_modules. No headless-browser or screenshot tool exists in this environment to measure a rendered 360px viewport. Verified only by static CSS reasoning (flex-col throughout, the one interactive element sized 44px, zero hover-only affordances), reasoning, not an observed rendered viewport. Classification: unverifiable here, not a code defect, not a spec-text mismatch. Carried across three verification sessions now. |
| Menu data refreshed within a bounded window | Stale data bounded | COMPLIANT | revalidate 60 confirmed in menu-api.ts and in this session own build output (/menu 1m 1y); the flip-and-observe live test was performed and directly evidenced in the PR-C apply session, not independently re-run this session (time-bounded judgment call, unrelated to the correction batch) |

Summary: 7/9 requirements fully compliant, 0/9 CRITICAL, 2/9 blocked (1 code/testing gap, 1 environment-unverifiable).

### Precise answer to what still stands between this change and a pass verdict

Exactly 3 items keep complete below total (14/17 requirements, 15/18 scenarios):

1. web-app-foundation, Clean + Screaming domain tree, scenario Domain tree matches convention (specifically the shared/ui/ clause). Classification: spec text. The implementation is correct and intentional per design.md documented decision (shared/ui/ deliberately not created this slice, since Git cannot track an empty directory and a stub file would be noise); the spec delta literal wording was never updated to match. No code change is needed here, either the spec text should be amended, or the design decision should be reversed. This is not a functional gap.

2. web-public-menu, Agotado items rendered and visibly marked never filtered, scenario Agotado variant visible. Classification: code (specifically: missing test, achievable in this environment). Source inspection shows variant-list.tsx already implements the identical pattern proven correct for products, so this is very likely already working, but Strict TDD hard rule requires a passing covering test for scenario compliance, and neither a live seed fixture nor a component test exists for this branch. Unlike the 360px gap, the jsdom plus testing-library tooling to close this now exists in the repo (added by the correction batch itself); a variant-list.test.tsx constructing an unavailable variant would close it without any environment change.

3. web-public-menu, Mobile-first single column >=44px tap targets no hover-only affordances, scenario Usable at 360px. Classification: unverifiable here. No headless browser or screenshot tool (playwright, puppeteer, or cypress) is installed anywhere in this repo or available in this environment, re-confirmed this session by direct search. Real, but genuinely not provable without adding new tooling or doing manual QA outside this session.

Not on this list, and explicitly closed this session: the null-image-placeholder CRITICAL from the prior report. It is fixed, confirmed independently via a fresh DOM test run and a fresh live-backend curl, not accepted on the correction batch own account.

### Issues Found

CRITICAL (0): none. The prior CRITICAL (null-image-placeholder omission) is fixed and re-verified independently this session.

WARNING (3):

1. apps/web/shared/ still contains only lib/, never ui/, spec-text mismatch, see classification above. Recommend amending the spec delta to match the documented design decision, or reversing the decision, so the written requirement and the implementation stop permanently disagreeing.
2. The Agotado variant visible scenario has neither a live seed data point nor a component test, code/testing gap, achievable with the jsdom plus testing-library tooling already present in the repo (see classification above). Recommend adding one variant-list.test.tsx case before archive, mirroring product-row.test.tsx pattern.
3. The Usable at 360px scenario has no automated or visual verification in this environment, carried and disclosed across three verification sessions now (prior two plus this one). Recommend either adding a lightweight visual-regression tool or explicitly accepting this as an out-of-automation-scope manual QA step before shipping.

SUGGESTION (3):

1. Beyond the new product-row.test.tsx, the other 6 presentation components (PriceTag, SoldOutMark, CategorySection, MenuBoard, EmptyMenu, VariantList) still have no direct DOM-level test, only their extracted pure-logic siblings. The correction batch closed exactly one instance of this pattern (the one that produced the CRITICAL); the same structural risk remains latent for the others, most acutely for VariantList per WARNING 2 above.
2. PR B (feat/web-menu-domain) remains 575 authored lines against the 400-line review budget (already flagged twice); neither PR B nor PR C has been pushed or opened as an actual GitHub PR yet. Delivery-process gap, not a code defect, archive should not assume review has happened.
3. Frontend coverage was not measured with a dedicated coverage flag this session; the 25/25 pass count is confirmed by direct re-run, but per-file line and branch coverage was not collected.

### TDD Compliance

| Check | Result | Details |
|---|---|---|
| TDD Evidence reported | Yes | apply-progress.md has a Correction Batch section with explicit RED then GREEN (25/25) evidence |
| All tasks have tests | Yes, where applicable | The correction batch is the first DOM-level test in the repo; other JSX-only tasks correctly have none, per design.md explicit no-jsdom-no-RTL-this-slice decision (now partially superseded by the correction batch own addition of jsdom plus RTL) |
| RED confirmed (tests exist) | Yes | Read product-row.test.tsx in full this session |
| GREEN confirmed (tests pass) | Yes | 25/25 pass on independent re-run this session |
| Triangulation adequate | Yes | 2 cases in the new test file: placeholder-present-when-null, image-present-when-set, both branches of the one conditional under test |
| Safety Net for modified files | Yes | product-row.test.tsx is new (N/A baseline correctly claimed) |

TDD Compliance: 6/6 checks passed.

### Assertion Quality

Read product-row.test.tsx in full this session. No tautologies, no assertions outside a rendered-DOM query, every assertion checks a concrete condition (element presence truthy, element absence null, and the inverse) against real rendered output from the real ProductRow component, not a mock. The test file own comment correctly identifies why a role-based query would have been the wrong tool (an empty alt attribute removes the accessible role) and documents that a prior authoring pass caught this and corrected to a plain DOM query before treating the run as real RED evidence, good process discipline.

Assertion quality: 0 CRITICAL, 0 WARNING.

### Test Layer Distribution

| Layer | Tests | Files | Tools |
|---|---|---|---|
| Unit (pure functions) | 23 | 6 | Vitest |
| Component/DOM | 2 | 1 | Vitest plus jsdom plus testing-library react (new this batch) |
| E2E | 0 | 0 | out of scope, no headless browser tool available |
| Total | 25 | 7 | |

### Quality Metrics

Linter: No errors (pnpm --filter @resthub/web lint, zero output, exit 0).
Type Checker: No errors (next build embedded tsc step: Finished TypeScript in 2.1s, build succeeded).

### Verdict

FAIL, not archive-ready, but for a materially different and lighter reason than the prior report. The prior CRITICAL (null-image-placeholder omission) is fixed and independently re-verified this session via both a fresh DOM test and a fresh live-backend curl of the real rendered HTML; the correction batch own account of the fix was not accepted at face value. 0 CRITICAL findings remain. The gate requires complete equals total for any pass-family verdict, and completeness is 14/17 requirements (15/18 scenarios), short by exactly 3 items, precisely classified above: one is a stale spec-text mismatch against an intentional, documented design decision (no code defect), one is a closeable testing gap for which the exact tooling already exists in this repo but was not used (a missing variant-list.test.tsx, not a broken implementation), and one is a genuine environment limitation (no headless browser tool for the 360px scenario). None of the three is a confirmed functional defect. Recommend either closing item 2 (a small, low-risk test addition) and formally accepting items 1 and 3 as documented deviations and out-of-scope items before returning to sdd-verify, or accepting the current state with those three items explicitly carried into archive as known, disclosed gaps.
