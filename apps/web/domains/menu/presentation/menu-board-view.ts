import type { Category, Menu } from "../domain/menu";

export type MenuBoardView =
  | { readonly kind: "empty" }
  | { readonly kind: "categories"; readonly categories: readonly Category[] };

/**
 * `categories.length === 0` is the one branch `MenuBoard` renders on. Pulled
 * out as a pure function so the empty-catalog requirement (spec M7) is
 * proven by a fast Vitest case instead of needing jsdom/RTL for this slice.
 */
export function resolveMenuBoardView(menu: Menu): MenuBoardView {
  return menu.categories.length === 0
    ? { kind: "empty" }
    : { kind: "categories", categories: menu.categories };
}
