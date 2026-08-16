// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import type { Menu } from "../domain/menu";
import { MenuBoard } from "./menu-board";

afterEach(() => {
  cleanup();
});

// Closes the review finding that `resolveMenuBoardView` duplicated
// `MenuBoard`'s own `categories.length === 0` branch in a separate pure
// function, then only proved a tagged union got constructed. Spec M7 requires
// a rendered empty-state message, not a constructed value — these assertions
// run against real rendered output, the same reason product-row.test.tsx and
// variant-list.test.tsx moved to RTL.
describe("MenuBoard", () => {
  it("renders the empty-catalog message when there are no categories", () => {
    const menu: Menu = { categories: [] };

    render(<MenuBoard menu={menu} />);

    expect(screen.getByText("El menú aún no está publicado.")).toBeTruthy();
  });

  it("renders a section per category, in order, when the catalog has categories", () => {
    const menu: Menu = {
      categories: [
        { id: 1, name: "Cecinas", slug: "cecinas", products: [] },
        { id: 2, name: "Bebidas", slug: "bebidas", products: [] },
      ],
    };

    render(<MenuBoard menu={menu} />);

    const headings = screen.getAllByRole("heading", { level: 2 });
    expect(headings.map((heading) => heading.textContent)).toEqual(["Cecinas", "Bebidas"]);
    expect(screen.queryByText("El menú aún no está publicado.")).toBeNull();
  });
});
