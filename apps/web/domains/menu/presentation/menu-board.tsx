import type { Menu } from "../domain/menu";
import { CategorySection } from "./category-section";
import { EmptyMenu } from "./empty-menu";
import { resolveMenuBoardView } from "./menu-board-view";

/** The menu's root: a deliberate empty state, never a blank page, when the
 * backend's `{"categories": []}` reaches here. */
export function MenuBoard({ menu }: { menu: Menu }) {
  const view = resolveMenuBoardView(menu);

  return view.kind === "empty" ? (
    <EmptyMenu />
  ) : (
    <div className="flex flex-1 flex-col">
      {view.categories.map((category) => (
        <CategorySection key={category.id} category={category} />
      ))}
    </div>
  );
}
