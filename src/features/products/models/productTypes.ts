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
  /** Number of variants, when the list endpoint includes them. */
  variantCount?: number;
}

export interface ProductVariant {
  id: string;
  productId: string;
  size?: string;
  color?: string;
  sku: string;
  costPrice?: number;
  priceOverride?: number;
  imageUrl?: string | null;
  isActive: boolean;
}

export interface ProductAttribute {
  id: string;
  productId: string;
  attributeKey: string;
  attributeValue: string;
}

export type PromoType = 'percentage' | 'fixed' | 'bundle';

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
}

export interface CreateVariantInput {
  branchId?: string;
  size?: string;
  color?: string;
  sku: string;
  costPrice?: number;
  priceOverride?: number;
  /** Set to null to remove the variant's image. */
  imageUrl?: string | null;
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
