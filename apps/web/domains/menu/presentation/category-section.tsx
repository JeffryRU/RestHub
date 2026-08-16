import type { Category } from "../domain/menu";
import { ProductRow } from "./product-row";

/** Level 1 of the menu hierarchy: a full-bleed sticky band per category. */
export function CategorySection({ category }: { category: Category }) {
  const headingId = `category-${category.slug}`;

  return (
    <section aria-labelledby={headingId}>
      <h2
        id={headingId}
        className="sticky top-0 z-10 bg-ground-raised px-4 py-3 font-display text-[2rem] leading-none tracking-wide text-bone uppercase"
      >
        {category.name}
      </h2>
      <ul className="px-4">
        {category.products.map((product) => (
          <ProductRow key={product.id} product={product} />
        ))}
      </ul>
    </section>
  );
}
