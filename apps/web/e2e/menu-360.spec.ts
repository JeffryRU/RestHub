import { expect, test, type Page } from "@playwright/test";

/**
 * Measures the `web-public-menu` spec's "Usable at 360px" scenario against
 * a real rendered page in a real browser — not an assertion that a Tailwind
 * class name exists. See
 * `openspec/changes/web-public-menu/specs/web-public-menu/spec.md`.
 *
 * This is a separate runner from `apps/web`'s Vitest suite (`pnpm test`):
 * Vitest's `include` glob (`domains/**\/*.test.{ts,tsx}`) never matches
 * this file, and Playwright's `testDir` (`./e2e`) never matches Vitest's
 * `.test.ts(x)` files, so the two runners stay independent.
 *
 * Requires a live, migrated, seeded backend — see `playwright.config.ts`'s
 * header comment for the exact manual startup commands.
 */

// Deliberately broad: any element a diner could tap. `[tabindex]:not([tabindex="-1"])`
// catches custom interactive widgets that skip a native element without an
// explicit ARIA role.
const INTERACTIVE_SELECTOR =
  'button, a[href], input, select, textarea, [role="button"], [tabindex]:not([tabindex="-1"])';

async function getHorizontalScrollMetrics(page: Page) {
  return page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }));
}

test.describe("/menu at a 360px viewport", () => {
  test.use({ viewport: { width: 360, height: 800 } });

  test("has no horizontal scroll, a single column, and every tappable element measures >=44x44px", async ({
    page,
  }) => {
    await page.goto("/menu");
    await expect(page.getByRole("heading", { name: "Menú", level: 1 })).toBeVisible();

    // 1. No horizontal scroll at 360px — a real DOM measurement, not a
    // class-name check.
    const { scrollWidth, clientWidth } = await getHorizontalScrollMetrics(page);
    expect(
      scrollWidth,
      `document.documentElement.scrollWidth (${scrollWidth}) must not exceed clientWidth (${clientWidth}) at a 360px viewport`,
    ).toBeLessThanOrEqual(clientWidth);

    // 2. Single column: every top-level product row (direct <li> children
    // of a category's <ul>, excluding nested variant <li>s inside
    // VariantList's own <ul>) must share the same left offset. A
    // multi-column layout (CSS grid/columns) would place alternating rows
    // at different x coordinates; a single stacked column keeps them
    // identical.
    const rows = page.locator("main section > ul > li");
    const rowCount = await rows.count();
    expect(
      rowCount,
      "the live backend must return at least one product row for the single-column check to measure anything real",
    ).toBeGreaterThan(0);

    const rowBoxes = await Promise.all(
      Array.from({ length: rowCount }, async (_, i) => {
        const box = await rows.nth(i).boundingBox();
        expect(box, `product row ${i} must be rendered and visible`).not.toBeNull();
        return box!;
      }),
    );
    const expectedLeftEdge = rowBoxes[0].x;
    for (const [i, box] of rowBoxes.entries()) {
      expect(
        box.x,
        `product row ${i} left edge (${box.x}) must match row 0's left edge (${expectedLeftEdge}) — a second column would shift it`,
      ).toBeCloseTo(expectedLeftEdge, 0);
    }

    // 3. Every tappable element measures at least 44x44px.
    const interactive = page.locator(INTERACTIVE_SELECTOR);
    const interactiveCount = await interactive.count();

    if (interactiveCount === 0) {
      // The public menu is read-only. This is a genuine, grep-confirmed
      // fact about the current happy-path render (real seeded categories,
      // products, and variants): zero <button>/<a href>/<input>/etc. exist
      // anywhere under domains/menu/presentation or app/menu/page.tsx —
      // only app/menu/error.tsx has one ("Reintentar"), and that route is
      // not reached by this navigation. A silent pass over zero elements
      // would prove nothing about tap-target sizing, so that fact is
      // asserted explicitly instead of being hidden behind an empty loop.
      test.info().annotations.push({
        type: "note",
        description:
          "Zero interactive elements exist on /menu's happy-path render — tap-target sizing is genuinely unmeasured by this run, not vacuously passed.",
      });
      expect(interactiveCount, "explicit, disclosed zero-interactive-elements case — see the annotation above").toBe(
        0,
      );
    } else {
      for (let i = 0; i < interactiveCount; i++) {
        const box = await interactive.nth(i).boundingBox();
        expect(box, `interactive element ${i} must be visible and rendered`).not.toBeNull();
        expect(box!.width, `interactive element ${i} width (${box!.width}px) must be >= 44px`).toBeGreaterThanOrEqual(
          44,
        );
        expect(
          box!.height,
          `interactive element ${i} height (${box!.height}px) must be >= 44px`,
        ).toBeGreaterThanOrEqual(44);
      }
    }
  });
});
