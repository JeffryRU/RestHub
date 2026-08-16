import type { Category, Menu, Pricing, Product, Variant } from "../domain/menu";
import type { CategoryWire, MenuWire, ProductVariantWire, ProductWire } from "./menu-wire";

/**
 * Normalizes the two wire fields (`price`, `variants`) that span four
 * possible states into the three-arm Pricing union. `apps/api` only
 * enforces the price XOR variants invariant in scripts/seed.py, never in
 * the request path, so this mapper must handle all four states without
 * throwing. Variants win when both are present: a fixed price would hide
 * orderable options, so showing variants is strictly more informative.
 */
function mapPricing(product: ProductWire): Pricing {
  if (product.variants.length > 0) {
    const [first, ...rest] = product.variants.map(mapVariant);
    if (first !== undefined) {
      return { kind: "variants", variants: [first, ...rest] };
    }
  }

  if (product.price !== null) {
    return { kind: "fixed", amount: product.price };
  }

  return { kind: "unpriced" };
}

function mapVariant(variant: ProductVariantWire): Variant {
  return {
    id: variant.id,
    name: variant.name,
    amount: variant.price,
    available: variant.is_available,
  };
}

function mapProduct(product: ProductWire): Product {
  return {
    id: product.id,
    name: product.name,
    description: product.description,
    imageUrl: product.image_url,
    available: product.is_available,
    pricing: mapPricing(product),
  };
}

function mapCategory(category: CategoryWire): Category {
  return {
    id: category.id,
    name: category.name,
    slug: category.slug,
    products: category.products.map(mapProduct),
  };
}

/** Total mapper: never throws, and preserves the backend's array order verbatim. */
export function mapMenu(wire: MenuWire): Menu {
  return { categories: wire.categories.map(mapCategory) };
}
