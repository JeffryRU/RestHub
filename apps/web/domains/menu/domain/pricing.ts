const PEN_FORMATTER = new Intl.NumberFormat("es-PE", {
  style: "currency",
  currency: "PEN",
});

/**
 * Formats an amount as "S/ 30.00". A module-level hoisted formatter avoids
 * constructing an Intl.NumberFormat per row on a page with many prices.
 */
export function formatPrice(amount: number): string {
  return PEN_FORMATTER.format(amount);
}
