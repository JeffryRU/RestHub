import { describe, expect, it } from "vitest";
import type { CategoryWire, MenuWire } from "./menu-wire";
import { mapMenu } from "./menu-mapper";

function wireMenu(categories: CategoryWire[]): MenuWire {
  return { categories };
}

describe("mapMenu", () => {
  it("maps a fixed-price product to pricing.kind 'fixed'", () => {
    const menu = mapMenu(
      wireMenu([
        {
          id: 1,
          name: "Cecinas",
          slug: "cecinas",
          sort_order: 0,
          products: [
            {
              id: 10,
              name: "Plato de cecinas",
              description: "Cecinas caseras",
              price: 30,
              is_available: true,
              image_url: null,
              sort_order: 0,
              variants: [],
            },
          ],
        },
      ]),
    );

    expect(menu.categories[0]?.products[0]?.pricing).toEqual({ kind: "fixed", amount: 30 });
  });

  it("maps a varianted product (price null) to pricing.kind 'variants'", () => {
    const menu = mapMenu(
      wireMenu([
        {
          id: 1,
          name: "Cecinas",
          slug: "cecinas",
          sort_order: 0,
          products: [
            {
              id: 11,
              name: "Fuente de cecinas",
              description: null,
              price: null,
              is_available: true,
              image_url: null,
              sort_order: 0,
              variants: [
                { id: 100, name: "Porcion 1", price: 40, sort_order: 0, is_available: true },
                { id: 101, name: "Porcion 2", price: 60, sort_order: 1, is_available: true },
              ],
            },
          ],
        },
      ]),
    );

    const pricing = menu.categories[0]?.products[0]?.pricing;
    expect(pricing?.kind).toBe("variants");
    if (pricing?.kind === "variants") {
      expect(pricing.variants).toEqual([
        { id: 100, name: "Porcion 1", amount: 40, available: true },
        { id: 101, name: "Porcion 2", amount: 60, available: true },
      ]);
    }
  });

  it("maps a product with neither price nor variants to pricing.kind 'unpriced'", () => {
    const menu = mapMenu(
      wireMenu([
        {
          id: 1,
          name: "Bebidas",
          slug: "bebidas",
          sort_order: 0,
          products: [
            {
              id: 12,
              name: "Sorpresa del dia",
              description: null,
              price: null,
              is_available: true,
              image_url: null,
              sort_order: 0,
              variants: [],
            },
          ],
        },
      ]),
    );

    expect(menu.categories[0]?.products[0]?.pricing).toEqual({ kind: "unpriced" });
  });

  it("prefers variants over a simultaneously present fixed price", () => {
    const menu = mapMenu(
      wireMenu([
        {
          id: 1,
          name: "Cecinas",
          slug: "cecinas",
          sort_order: 0,
          products: [
            {
              id: 13,
              name: "Ambiguo",
              description: null,
              price: 25,
              is_available: true,
              image_url: null,
              sort_order: 0,
              variants: [{ id: 102, name: "Unica", price: 25, sort_order: 0, is_available: true }],
            },
          ],
        },
      ]),
    );

    expect(menu.categories[0]?.products[0]?.pricing.kind).toBe("variants");
  });

  it("maps an empty catalog to an empty categories array", () => {
    const menu = mapMenu(wireMenu([]));

    expect(menu).toEqual({ categories: [] });
  });

  it("preserves array order at the category, product, and variant level", () => {
    const menu = mapMenu(
      wireMenu([
        {
          id: 2,
          name: "Bebidas",
          slug: "bebidas",
          sort_order: 1,
          products: [
            {
              id: 21,
              name: "Segunda",
              description: null,
              price: 8,
              is_available: true,
              image_url: null,
              sort_order: 1,
              variants: [],
            },
          ],
        },
        {
          id: 1,
          name: "Cecinas",
          slug: "cecinas",
          sort_order: 0,
          products: [
            {
              id: 10,
              name: "Primera",
              description: null,
              price: 30,
              is_available: true,
              image_url: null,
              sort_order: 0,
              variants: [
                { id: 200, name: "B", price: 5, sort_order: 1, is_available: true },
                { id: 199, name: "A", price: 4, sort_order: 0, is_available: true },
              ],
            },
          ],
        },
      ]),
    );

    // Mapper preserves the backend's array order verbatim; it never re-sorts.
    expect(menu.categories.map((c) => c.id)).toEqual([2, 1]);
    expect(menu.categories[1]?.products.map((p) => p.id)).toEqual([10]);
    const pricing = menu.categories[1]?.products[0]?.pricing;
    if (pricing?.kind === "variants") {
      expect(pricing.variants.map((v) => v.id)).toEqual([200, 199]);
    } else {
      throw new Error("expected variants pricing");
    }
  });

  it("maps a null image_url to imageUrl: null", () => {
    const menu = mapMenu(
      wireMenu([
        {
          id: 1,
          name: "Cecinas",
          slug: "cecinas",
          sort_order: 0,
          products: [
            {
              id: 10,
              name: "Plato de cecinas",
              description: null,
              price: 30,
              is_available: true,
              image_url: null,
              sort_order: 0,
              variants: [],
            },
          ],
        },
      ]),
    );

    expect(menu.categories[0]?.products[0]?.imageUrl).toBeNull();
  });
});
