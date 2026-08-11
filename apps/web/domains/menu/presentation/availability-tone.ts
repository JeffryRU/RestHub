export type AvailabilityTone = "available" | "soldOut";

/**
 * Shared by `ProductRow` and `VariantList`: both read `available` directly
 * off their own domain data (never a boolean prop passed into a shared
 * component) to pick their own text-color tone. Sold-out items never leave
 * the lime price rail by accident — this is the single place that decides.
 */
export function describeAvailabilityTone(available: boolean): AvailabilityTone {
  return available ? "available" : "soldOut";
}

// Structural lookups, not logic — every branch already lives in
// describeAvailabilityTone above. Co-located here as the single source of
// truth for the "maíz y limón" tone-to-class mapping (design.md). The
// `--agotado` CSS token (globals.css) is deliberately Spanish-named — it's
// diner-facing design vocabulary, not a code identifier.
export const AVAILABILITY_NAME_CLASS: Record<AvailabilityTone, string> = {
  available: "text-bone",
  soldOut: "text-agotado",
};

export const AVAILABILITY_DESCRIPTION_CLASS: Record<AvailabilityTone, string> = {
  available: "text-bone-dim",
  soldOut: "text-agotado",
};

export const AVAILABILITY_PRICE_CLASS: Record<AvailabilityTone, string> = {
  available: "text-lima",
  soldOut: "text-agotado",
};

export const AVAILABILITY_RULE_CLASS: Record<AvailabilityTone, string> = {
  available: "border-lima/40",
  soldOut: "border-agotado/50",
};
