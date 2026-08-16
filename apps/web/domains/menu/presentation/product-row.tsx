import type { Product } from "../domain/menu";
import {
  AVAILABILITY_DESCRIPTION_CLASS,
  AVAILABILITY_NAME_CLASS,
  AVAILABILITY_PRICE_CLASS,
  describeAvailabilityTone,
} from "./availability-tone";
import { PriceTag } from "./price-tag";
import { SoldOutMark } from "./sold-out-mark";
import { VariantList } from "./variant-list";

/**
 * Level 2 of the menu hierarchy: name, price and (when present) description
 * and image. `product.available` is domain data read to choose this row's
 * own subtree/tone — not a boolean prop threaded into a shared component.
 * The row stays in place and in order when sold out; it never disappears.
 */
export function ProductRow({ product }: { product: Product }) {
  const tone = describeAvailabilityTone(product.available);

  return (
    <li className="border-t border-ground-raised/60 py-3.5">
      {product.imageUrl !== null ? (
        // next/image requires an allowlisted remotePatterns host; none is
        // chosen yet (design.md, "plain <img> this slice").
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={product.imageUrl}
          alt=""
          loading="lazy"
          decoding="async"
          className="mb-2 aspect-video w-full rounded-sm object-cover"
        />
      ) : (
        // A null image_url is a deliberate placeholder slot, never an
        // omitted one (spec: "Null image_url renders a deliberate
        // placeholder"). Decorative like the real <img alt="">, so it stays
        // out of the accessibility tree instead of announcing filler text.
        <div
          data-testid="product-image-placeholder"
          aria-hidden="true"
          className="mb-2 aspect-video w-full rounded-sm bg-ground-raised/60"
        />
      )}
      <div className="flex items-baseline gap-4">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
            <span
              className={`font-display text-[1.125rem] leading-tight ${AVAILABILITY_NAME_CLASS[tone]}`}
            >
              {product.name}
            </span>
            {!product.available && <SoldOutMark />}
          </div>
          {product.description !== null && (
            <p
              className={`mt-0.5 font-description text-[1rem] leading-normal italic ${AVAILABILITY_DESCRIPTION_CLASS[tone]}`}
            >
              {product.description}
            </p>
          )}
        </div>
        <span className={AVAILABILITY_PRICE_CLASS[tone]}>
          <PriceTag pricing={product.pricing} />
        </span>
      </div>
      {product.pricing.kind === "variants" && <VariantList variants={product.pricing.variants} />}
    </li>
  );
}
