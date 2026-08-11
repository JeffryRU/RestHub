import { describe, expect, it } from "vitest";
import { resolveMenuBoardView } from "./menu-board-view";

describe("resolveMenuBoardView", () => {
  it("resolves to the empty state when the catalog has no categories", () => {
    expect(resolveMenuBoardView({ categories: [] })).toEqual({ kind: "empty" });
  });

  it("resolves to the categories state and preserves array order when categories exist", () => {
    const categories = [
      { id: 1, name: "Cecinas", slug: "cecinas", products: [] },
      { id: 2, name: "Bebidas", slug: "bebidas", products: [] },
    ];
    expect(resolveMenuBoardView({ categories })).toEqual({ kind: "categories", categories });
  });
});
