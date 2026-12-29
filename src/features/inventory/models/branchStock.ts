import type { StockLevel, VariantBranchStock } from './inventoryTypes';

/** The most branches to compare side by side. */
export const MAX_COMPARED = 5;

/** Low without a reorder point. The backend uses the same limits: 0 or less is out of stock. */
export const LOW_STOCK_THRESHOLD = 5;
export const stockLevel = (qty: number, reorderPoint = 0): StockLevel =>
  qty <= 0 ? 'out' : qty <= (reorderPoint || LOW_STOCK_THRESHOLD) ? 'low' : 'ok';

/** "20", or "5 to 20" when the branches differ. */
export const rangeText = (numbers: number[]): string => {
  const [low, high] = [Math.min(...numbers), Math.max(...numbers)];
  return low === high ? String(low) : `${low} to ${high}`;
};

/** For the stock of several branches together. */
export const totalReorderPoint = (stocks: VariantBranchStock[]): number => stocks.reduce((sum, s) => sum + s.reorderPoint, 0);

/** In how many branches one variant is out of stock, low or fine. */
export const countLevels = (stocks: VariantBranchStock[]): Record<StockLevel, number> => {
  const counts: Record<StockLevel, number> = { out: 0, low: 0, ok: 0 };
  stocks.forEach((s) => { counts[stockLevel(s.quantity, s.reorderPoint)] += 1; });
  return counts;
};

/** The branches to list for one variant, the lowest stock first. */
export const listBranches = (stocks: VariantBranchStock[], search: string, needsStockOnly: boolean): VariantBranchStock[] => {
  const term = search.trim().toLowerCase();
  return stocks
    .filter((s) => (!needsStockOnly || stockLevel(s.quantity, s.reorderPoint) !== 'ok') && s.branchName.toLowerCase().includes(term))
    .sort((a, b) => a.quantity - b.quantity || a.branchName.localeCompare(b.branchName));
};
