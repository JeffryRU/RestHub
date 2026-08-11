// Wire DTOs mirroring apps/api/src/resthub/schemas/menu.py field-for-field.
// snake_case stops here: no other file may declare a type shaped like this.

export type ProductVariantWire = {
  id: number;
  name: string;
  price: number;
  sort_order: number;
  is_available: boolean;
};

export type ProductWire = {
  id: number;
  name: string;
  description: string | null;
  price: number | null;
  is_available: boolean;
  image_url: string | null;
  sort_order: number;
  variants: ProductVariantWire[];
};

export type CategoryWire = {
  id: number;
  name: string;
  slug: string;
  sort_order: number;
  products: ProductWire[];
};

export type MenuWire = {
  categories: CategoryWire[];
};
