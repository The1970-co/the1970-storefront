import type { Spin360 } from "@/components/ProductSpin360";

export type MarketCode = 'VN' | 'INTL';
export type StorefrontVariant = {
  id: string;
  sku: string;
  color: string;
  size: string;
  price: number;
  compareAtPrice?: number;
  stock: number;
  imageUrl?: string | null;
};
export type StorefrontProduct = {
  id: string;
  slug: string;
  productId?: string;
  colorKey?: string;
  featured?: boolean;
  colorDisplayMode?: "GROUPED" | "SEPARATE";
  name: string;
  titleVi?: string;
  titleEn?: string;
  description?: string | null;
  imageUrl?: string | null;
  category?: string | null;
  variants: StorefrontVariant[];
  spin360?: Spin360 | null;
};
