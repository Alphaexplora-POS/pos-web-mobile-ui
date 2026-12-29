import type { StockLevel, VariantBranchStock } from './inventoryTypes';

/** Up to this many branches each get their own column. With more, the branches are in a list under the variant. */
export const MAX_BRANCH_COLUMNS = 4;
/** The most branches to compare side by side. */
export const MAX_COMPARED = 5;

/** The backend uses the same limits: 0 or less is out of stock, 1 to 5 is low. */
export const LOW_STOCK_THRESHOLD = 5;
export const stockLevel = (qty: number): StockLevel => (qty <= 0 ? 'out' : qty <= LOW_STOCK_THRESHOLD ? 'low' : 'ok');

/** In how many branches one variant is out of stock, low or fine. */
export const countLevels = (stocks: VariantBranchStock[]): Record<StockLevel, number> => {
  const counts: Record<StockLevel, number> = { out: 0, low: 0, ok: 0 };
  stocks.forEach((s) => { counts[stockLevel(s.quantity)] += 1; });
  return counts;
};

/** The branches to list for one variant, the lowest stock first. */
export const listBranches = (stocks: VariantBranchStock[], search: string, needsStockOnly: boolean): VariantBranchStock[] => {
  const term = search.trim().toLowerCase();
  return stocks
    .filter((s) => (!needsStockOnly || stockLevel(s.quantity) !== 'ok') && s.branchName.toLowerCase().includes(term))
    .sort((a, b) => a.quantity - b.quantity || a.branchName.localeCompare(b.branchName));
};
