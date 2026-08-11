export type Variant = {
  readonly id: number;
  readonly name: string;
  readonly amount: number;
  readonly available: boolean;
};

export type Pricing =
  | { readonly kind: "fixed"; readonly amount: number }
  | { readonly kind: "variants"; readonly variants: readonly [Variant, ...Variant[]] }
  | { readonly kind: "unpriced" };

export type Product = {
  readonly id: number;
  readonly name: string;
  readonly description: string | null;
  readonly imageUrl: string | null;
  readonly available: boolean;
  readonly pricing: Pricing;
};

export type Category = {
  readonly id: number;
  readonly name: string;
  readonly slug: string;
  readonly products: readonly Product[];
};

export type Menu = {
  readonly categories: readonly Category[];
};
