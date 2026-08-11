import { describe, expect, it } from "vitest";
import { describePricing } from "./price-tag-view";

// Intl.NumberFormat('es-PE', { style: 'currency' }) separates the "S/"
// symbol from the amount with U+00A0 (non-breaking space), matching
// domain/pricing.test.ts.
const NBSP = " ";

describe("describePricing", () => {
  it("formats a fixed price using the PEN formatter", () => {
    expect(describePricing({ kind: "fixed", amount: 30 })).toBe(`S/${NBSP}30.00`);
  });

  it("returns null for the variants arm, since each variant renders its own price", () => {
    expect(
      describePricing({
        kind: "variants",
        variants: [{ id: 1, name: "Porción 1", amount: 40, available: true }],
      }),
    ).toBeNull();
  });

  it("returns the unpriced label instead of blank or NaN", () => {
    expect(describePricing({ kind: "unpriced" })).toBe("Precio a consultar");
  });
});
