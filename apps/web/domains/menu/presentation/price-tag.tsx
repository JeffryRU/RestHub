import type { Pricing } from "../domain/menu";
import { describePricing } from "./price-tag-view";

/**
 * Renders on the price rail. Deliberately colorless (`text-current`): the
 * caller (`ProductRow`, `VariantList`) always wraps this in an element that
 * sets the tone color, because the same price text is lima when available
 * and agotado when sold out — a fact about the row, not about PriceTag.
 */
export function PriceTag({ pricing }: { pricing: Pricing }) {
  const label = describePricing(pricing);

  if (label === null) {
    return null;
  }

  return (
    <span className="shrink-0 pl-4 font-display text-[1.125rem] leading-none tabular-nums text-current">
      {label}
    </span>
  );
}
