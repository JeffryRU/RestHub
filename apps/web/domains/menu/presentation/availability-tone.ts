export type AvailabilityTone = "available" | "soldOut";

type ToneClasses = {
  readonly name: string;
  readonly description: string;
  readonly price: string;
  readonly rule: string;
};

/**
 * Shared by `ProductRow` and `VariantList`: both read `available` directly
 * off their own domain data (never a boolean prop passed into a shared
 * component) to key into this lookup and pick their own text-color tone.
 * Sold-out items never leave the lime price rail by accident — this is the
 * single place that decides. One record keyed by tone, not four parallel
 * `Record<AvailabilityTone, string>`s, so a third tone can't be added to one
 * of the four and forgotten in the others. The `--agotado` CSS token
 * (globals.css) is deliberately Spanish-named — it's diner-facing design
 * vocabulary, not a code identifier.
 */
export const TONE_CLASSES: Record<AvailabilityTone, ToneClasses> = {
  available: {
    name: "text-bone",
    description: "text-bone-dim",
    price: "text-lima",
    rule: "border-lima/40",
  },
  soldOut: {
    name: "text-agotado",
    description: "text-agotado",
    price: "text-agotado",
    rule: "border-agotado/50",
  },
};
