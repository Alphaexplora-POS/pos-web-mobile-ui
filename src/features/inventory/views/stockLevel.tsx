import type { InventoryProduct, StockLevel } from '../models/inventoryTypes';

/** Same thresholds as the backend: 0 or less is out of stock, 1–5 is low. */
export const LOW_STOCK_THRESHOLD = 5;

export const stockLevel = (qty: number): StockLevel => (qty <= 0 ? 'out' : qty <= LOW_STOCK_THRESHOLD ? 'low' : 'ok');

export const stockClass = (qty: number) => {
  const level = stockLevel(qty);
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
