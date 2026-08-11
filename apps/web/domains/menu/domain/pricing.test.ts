import { describe, expect, it } from "vitest";
import { formatPrice } from "./pricing";

// Intl.NumberFormat('es-PE', { style: 'currency' }) separates the "S/"
// symbol from the amount with U+00A0 (non-breaking space), not a plain space.
const NBSP = " ";

describe("formatPrice", () => {
  it("formats a whole-number amount as PEN currency", () => {
    expect(formatPrice(30)).toBe(`S/${NBSP}30.00`);
  });

  it("formats zero as a price, not as blank", () => {
    expect(formatPrice(0)).toBe(`S/${NBSP}0.00`);
  });

  it("formats a fractional amount with two decimal places", () => {
    expect(formatPrice(8.5)).toBe(`S/${NBSP}8.50`);
  });
});
