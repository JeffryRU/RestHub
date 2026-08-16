import type { Menu } from "../domain/menu";
import { CategorySection } from "./category-section";
import { EmptyMenu } from "./empty-menu";

/** The menu's root: a deliberate empty state, never a blank page, when the
 * backend's `{"categories": []}` reaches here. */
export function MenuBoard({ menu }: { menu: Menu }) {
  return menu.categories.length === 0 ? (
    <EmptyMenu />
  ) : (
    <div className="flex flex-1 flex-col">
      {menu.categories.map((category) => (
        <CategorySection key={category.id} category={category} />
      ))}
    </div>
  );
}
