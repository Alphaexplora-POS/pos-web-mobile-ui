import type { Category, Product } from './productTypes';

/** null = follow the level above: a product its category, a category its parent. Nothing set = not covered. */
export type ScPwdSetting = boolean | null;

const byId = (categories: Category[], id: string | null) => categories.find((c) => c.id === id);

export const isCategoryCovered = (category: Pick<Category, 'parentId' | 'scPwdEligible'> | undefined, categories: Category[]): boolean =>
  category?.scPwdEligible ?? byId(categories, category?.parentId ?? null)?.scPwdEligible ?? false;

export const isProductCovered = (product: Pick<Product, 'categoryId' | 'scPwdEligible'>, categories: Category[]): boolean =>
  product.scPwdEligible ?? isCategoryCovered(byId(categories, product.categoryId), categories);
