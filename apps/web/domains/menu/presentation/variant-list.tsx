import type { Variant } from "../domain/menu";
import {
  AVAILABILITY_NAME_CLASS,
  AVAILABILITY_PRICE_CLASS,
  AVAILABILITY_RULE_CLASS,
  describeAvailabilityTone,
} from "./availability-tone";
import { PriceTag } from "./price-tag";
import { SoldOutMark } from "./sold-out-mark";

/**
 * Level 3 of the menu hierarchy: a hairline rule + 12px inset states
 * "belongs to the dish above" without eating a small screen's width with
 * indentation. Never renders empty — `variants` is a non-empty tuple at the
 * type level, so there is nothing to guard against.
 */
export function VariantList({ variants }: { variants: readonly [Variant, ...Variant[]] }) {
  return (
    <ul className="mt-2 flex flex-col gap-2">
      {variants.map((variant) => {
        const tone = describeAvailabilityTone(variant.available);

        return (
          <li
            key={variant.id}
            className={`flex flex-wrap items-baseline gap-x-2 gap-y-1 border-l pl-3 ${AVAILABILITY_RULE_CLASS[tone]}`}
          >
            <span
              className={`min-w-0 flex-1 font-display text-[0.833rem] leading-tight ${AVAILABILITY_NAME_CLASS[tone]}`}
            >
              {variant.name}
            </span>
            {!variant.available && <SoldOutMark />}
            <span className={AVAILABILITY_PRICE_CLASS[tone]}>
              <PriceTag pricing={{ kind: "fixed", amount: variant.amount }} />
            </span>
          </li>
        );
      })}
    </ul>
  );
}
