export interface Category {
  id: string;
  name: string;
  parentId: string | null;
  isActive: boolean;
  /** Covered by the senior citizen / PWD discount; null = same as the parent. */
  scPwdEligible: boolean | null;
}

export interface Product {
  id: string;
  name: string;
  description: string;
  basePrice: number;
  imageUrl?: string | null;
  categoryId: string;
  isActive: boolean;
  /** Covered by the senior citizen / PWD discount; null = same as its category. */
  scPwdEligible: boolean | null;
  /** Sold without VAT to every customer. */
  vatExempt: boolean;
  genericName?: string;
  requiresPrescription: boolean;
  /** Stock coming in needs an expiry date. */
  trackExpiry: boolean;
  /** Number of variants, when the list endpoint includes them. */
  variantCount?: number;
}

/** Several pieces sold as one, for example a box of 100. Stock is always counted in pieces. */
export interface VariantPack {
  name: string;
  size: number;
  price: number;
  barcode?: string | null;
}

/** "Box of 100" */
export const packLabel = (pack: Pick<VariantPack, 'name' | 'size'>): string => `${pack.name} of ${pack.size}`;

export interface ProductVariant {
  id: string;
  productId: string;
  size?: string;
  color?: string;
  sku: string;
  barcode?: string;
  costPrice?: number;
  priceOverride?: number;
  imageUrl?: string | null;
  packs: VariantPack[];
  isActive: boolean;
}

export interface ProductFilters {
  /** Name, SKU or barcode. */
  search?: string;
  categoryId?: string;
  status: 'active' | 'inactive' | 'all';
}

/** One SKU with its product. */
export interface SkuRow {
  /** Null for a product that has no SKU yet. */
  id: string | null;
  productId: string;
  productName: string;
  categoryId: string | null;
  categoryName: string | null;
  sku: string | null;
  barcode: string | null;
  label: string | null;
  size: string | null;
  color: string | null;
  /** What the customer pays: its own price, or the product's. */
  price: number;
  priceOverride: number | null;
  /** Missing for people who may not see the cost. */
  costPrice?: number | null;
  /** In the chosen branch, or in all of them together. */
  stock: number;
  isActive: boolean;
  productIsActive: boolean;
  imageUrl: string | null;
}

export interface SkuFilters {
  search?: string;
  categoryId?: string;
  status: 'active' | 'inactive' | 'all';
  branchId?: string;
}

export interface ProductAttribute {
  id: string;
  productId: string;
  attributeKey: string;
  attributeValue: string;
}

export type PromoType = 'percentage' | 'fixed' | 'buy1take1' | 'bundle';

export interface PromotionApplicableItem {
  id: string;
  scope: 'product' | 'category';
  productId?: string;
  categoryId?: string;
}

export interface Promotion {
  id: string;
  name: string;
  promoType: PromoType;
  config: Record<string, unknown>;
  isStackable: boolean;
  isActive: boolean;
  startDate?: string;
  endDate?: string;
  applicableItems: PromotionApplicableItem[];
}

export interface CreateProductInput {
  name: string;
  description: string;
  basePrice: number;
  imageUrl?: string | null;
  categoryId: string;
  scPwdEligible?: boolean | null;
  vatExempt?: boolean;
  genericName?: string | null;
  requiresPrescription?: boolean;
  trackExpiry?: boolean;
}

export interface CreateVariantInput {
  branchId?: string;
  /** null clears a saved size, color or barcode. */
  size?: string | null;
  color?: string | null;
  sku: string;
  barcode?: string | null;
  costPrice?: number;
  priceOverride?: number;
  /** Set to null to remove the variant's image. */
  imageUrl?: string | null;
  /** Replaces the packs it has. */
  packs?: VariantPack[];
}

export interface CreatePromoInput {
  name: string;
  promoType: PromoType;
  config: Record<string, unknown>;
  isStackable: boolean;
  isActive: boolean;
  /** null takes a saved date away; undefined leaves it as it is. */
  startDate?: string | null;
  endDate?: string | null;
  applicableItems: { scope: 'product' | 'category'; productId?: string; categoryId?: string }[];
}

/** e.g. "S - Black". */
export const variantName = (v: { size?: string | null; color?: string | null }): string =>
  [v.size, v.color].filter(Boolean).join(' - ') || 'Default';
