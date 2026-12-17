import type { InventoryProduct } from '../models/inventoryTypes';
import VariantThumb from '../../products/views/VariantThumb';
import { ProductStockFlag, stockClass } from './stockLevel';

interface InventoryProductTableProps {
  products: InventoryProduct[];
  selectedIds: Set<string>;
  canSelect: boolean;
  onToggleSelect: (id: string) => void;
  onToggleAll: () => void;
  onOpen: (product: InventoryProduct) => void;
  /** Rows that just changed after a save; they glow briefly. */
  flashIds?: Set<string>;
}

export default function InventoryProductTable({
  products,
  selectedIds,
  canSelect,
  onToggleSelect,
  onToggleAll,
  onOpen,
  flashIds,
}: InventoryProductTableProps) {
  const allSelected = products.length > 0 && products.every((p) => selectedIds.has(p.id));
  return (
    <div className="overflow-x-auto rounded-lg border border-line bg-white">
      <table className="w-full text-base">
        <thead>
          <tr className="border-b border-line bg-canvas">
            {canSelect && (
              <th className="w-10 py-3 pl-4 text-left">
                <input
                  type="checkbox"
                  checked={allSelected}
                  onChange={onToggleAll}
                  aria-label="Select all products on this page"
                  className="h-4 w-4 accent-brand"
                />
              </th>
            )}
            <th className={`whitespace-nowrap py-3 text-left font-semibold text-ink-muted ${canSelect ? '' : 'pl-4'}`}>Product</th>
            <th className="whitespace-nowrap py-3 text-left font-semibold text-ink-muted">Category</th>
            <th className="whitespace-nowrap px-3 py-3 text-right font-semibold text-ink-muted">Variants</th>
            <th className="whitespace-nowrap px-3 py-3 text-right font-semibold text-ink-muted">On Hand</th>
            <th className="whitespace-nowrap py-3 pl-6 text-left font-semibold text-ink-muted">Stock</th>
            <th className="whitespace-nowrap py-3 pr-4 text-left font-semibold text-ink-muted">Status</th>
          </tr>
        </thead>
        <tbody>
          {products.map((p) => (
            <tr
              key={p.id}
              className={`cursor-pointer border-b border-line transition-colors last:border-0 hover:bg-canvas ${
                selectedIds.has(p.id) ? 'bg-brand-light/40' : ''
              } ${flashIds?.has(p.id) ? 'animate-flash' : ''}`}
              onClick={() => onOpen(p)}
            >
              {canSelect && (
                <td className="py-3 pl-4" onClick={(e) => e.stopPropagation()}>
                  <input
                    type="checkbox"
                    checked={selectedIds.has(p.id)}
                    onChange={() => onToggleSelect(p.id)}
                    aria-label={`Select ${p.name}`}
                    className="h-4 w-4 accent-brand"
                  />
                </td>
              )}
              <td className={`py-3 ${canSelect ? '' : 'pl-4'}`}>
                <button
                  type="button"
                  className="flex items-center gap-3 text-left font-medium text-ink-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
                  onClick={(e) => {
                    e.stopPropagation();
                    onOpen(p);
                  }}
                >
                  <VariantThumb url={p.imageUrl} />
                  <span className="[overflow-wrap:anywhere]">{p.name}</span>
                </button>
              </td>
              <td className="py-3 text-ink-secondary">{p.categoryName}</td>
              <td className="px-3 py-3 text-right tabular-nums">{p.variantCount}</td>
              <td className={`px-3 py-3 text-right tabular-nums ${stockClass(p.totalQuantity)}`}>{p.totalQuantity}</td>
              <td className="py-3 pl-6"><ProductStockFlag product={p} /></td>
              <td className="py-3 pr-4">
                <span className={`rounded px-3 py-1 text-sm ${p.isActive ? 'bg-success-light text-success' : 'bg-surface-hover text-ink-muted'}`}>
                  {p.isActive ? 'Active' : 'Inactive'}
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
