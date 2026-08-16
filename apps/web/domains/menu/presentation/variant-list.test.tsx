// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import type { Variant } from "../domain/menu";
import { VariantList } from "./variant-list";

afterEach(() => {
  cleanup();
});

function buildVariant(overrides: Partial<Variant> = {}): Variant {
  return {
    id: 1,
    name: "Porción 1",
    amount: 20,
    available: true,
    ...overrides,
  };
}

// Closes the "Agotado variant visible" spec scenario: VariantList already
// applies the same `{!variant.available && <SoldOutMark />}` pattern proven
// for ProductRow, but nothing exercised it in the DOM and no seed fixture
// has an unavailable variant, so the branch was unverified.
describe("VariantList", () => {
  it("renders the sold-out mark for an unavailable variant, and keeps the variant in the list", () => {
    const variant = buildVariant({ id: 2, name: "Porción 2", available: false });

    render(<VariantList variants={[variant]} />);

    // Still present, not filtered out.
    expect(screen.getByText(variant.name)).toBeTruthy();
    expect(screen.getByText("Agotado")).toBeTruthy();
  });

  it("does not render the sold-out mark for an available variant", () => {
    const variant = buildVariant({ id: 3, name: "Porción 3", available: true });

    render(<VariantList variants={[variant]} />);

    expect(screen.getByText(variant.name)).toBeTruthy();
    expect(screen.queryByText("Agotado")).toBeNull();
  });
});
