// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import type { Product } from "../domain/menu";
import { ProductRow } from "./product-row";

afterEach(() => {
  cleanup();
});

function buildProduct(overrides: Partial<Product> = {}): Product {
  return {
    id: 1,
    name: "Plato de cecinas",
    description: null,
    imageUrl: null,
    available: true,
    pricing: { kind: "fixed", amount: 30 },
    ...overrides,
  };
}

// Closes the CRITICAL verify finding: a pure-function unit test cannot prove
// what actually lands in the DOM. `product.imageUrl !== null && (...)`
// omitted the image slot entirely for a null image instead of rendering the
// spec-required placeholder — that bug was invisible to the extracted-logic
// test strategy alone, so these assertions run against real rendered output.
describe("ProductRow", () => {
  it("renders a placeholder in the image slot when imageUrl is null", () => {
    const { container } = render(
      <ul>
        <ProductRow product={buildProduct({ imageUrl: null })} />
      </ul>,
    );

    const placeholder = screen.getByTestId("product-image-placeholder");
    expect(placeholder).toBeTruthy();
    // `<img alt="">` is decorative and has no accessible "img" role, so the
    // real bug (an image with a real URL) must be checked via a plain DOM
    // query, not screen.getByRole — the same reason the second case below
    // does too.
    expect(container.querySelector("img")).toBeNull();
  });

  it("renders the real image, not the placeholder, when imageUrl is present", () => {
    const { container } = render(
      <ul>
        <ProductRow product={buildProduct({ imageUrl: "https://cdn.example.com/plato.jpg" })} />
      </ul>,
    );

    const image = container.querySelector("img");
    expect(image).not.toBeNull();
    expect(image?.getAttribute("src")).toBe("https://cdn.example.com/plato.jpg");
    expect(screen.queryByTestId("product-image-placeholder")).toBeNull();
  });
});
