import type { Pricing } from "../domain/menu";
import { formatPrice } from "../domain/pricing";

/**
 * Reduces the three-arm Pricing union to what `PriceTag` renders. The
 * `variants` arm resolves to `null`: a varianted product has nothing of its
 * own to show on the product row, because `VariantList` renders each
 * variant's own price. `unpriced` renders as visible information instead of
 * a blank cell or `NaN` — the illegal-but-reachable state stays honest.
 */
export function describePricing(pricing: Pricing): string | null {
  switch (pricing.kind) {
    case "fixed":
      return formatPrice(pricing.amount);
    case "variants":
      return null;
    case "unpriced":
      return "Precio a consultar";
  }
}
