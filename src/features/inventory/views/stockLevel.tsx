import type { InventoryProduct, StockLevel, VariantBranchStock } from '../models/inventoryTypes';
import { countLevels, stockLevel } from '../models/branchStock';

const LEVEL_PILL: Record<StockLevel, { label: string; className: string }> = {
  out: { label: 'Out of stock', className: 'bg-error/10 text-error' },
  low: { label: 'Low', className: 'bg-warning/10 text-warning' },
  ok: { label: 'OK', className: 'bg-success-light text-success' },
};
const pillClass = 'inline-block whitespace-nowrap rounded px-2 py-0.5 text-xs font-medium';

export function StockPill({ quantity, reorderPoint }: { quantity: number; reorderPoint?: number }) {
  const { label, className } = LEVEL_PILL[stockLevel(quantity, reorderPoint)];
  return <span className={`${pillClass} ${className}`}>{label}</span>;
}

/** "3 out, 2 low, 25 OK" for one variant over all branches. */
export function BranchSummary({ stocks }: { stocks: VariantBranchStock[] }) {
  const counts = countLevels(stocks);
  return (
    <span className="flex gap-1.5">
      {(['out', 'low', 'ok'] as const).filter((level) => counts[level] > 0).map((level) => (
        <span key={level} className={`${pillClass} ${LEVEL_PILL[level].className}`}>
          {counts[level]} {level === 'ok' ? 'OK' : level}
        </span>
      ))}
    </span>
  );
}

export const stockClass = (qty: number, reorderPoint?: number) => {
  const level = stockLevel(qty, reorderPoint);
  if (level === 'out') return 'text-error font-semibold';
  if (level === 'low') return 'text-warning font-semibold';
  return 'text-success font-medium';
};

/** Product-level flag: worst state among its active variants. */
export const productStockLevel = (p: InventoryProduct): StockLevel =>
  p.outOfStockCount > 0 ? 'out' : p.lowStockCount > 0 ? 'low' : 'ok';

export function ProductStockFlag({ product }: { product: InventoryProduct }) {
  const level = productStockLevel(product);
  if (product.variantCount === 0) {
    return <span className="rounded bg-surface-hover px-2 py-1 text-xs font-medium text-ink-muted">No variants</span>;
  }
  if (level === 'ok') {
    return <span className="rounded bg-success-light px-2 py-1 text-xs font-medium text-success">In stock</span>;
  }
  const parts = [
    product.outOfStockCount > 0 ? `${product.outOfStockCount} out` : null,
    product.lowStockCount > 0 ? `${product.lowStockCount} low` : null,
  ].filter(Boolean);
  return (
    <span
      className={`rounded px-2 py-1 text-xs font-medium ${
        level === 'out' ? 'bg-error/10 text-error' : 'bg-warning/10 text-warning'
      }`}
    >
      {parts.join(' · ')}
    </span>
  );
}
