import type { Product } from '../models/productTypes';
import VariantThumb from './VariantThumb';

interface ProductTableProps {
  products: Product[];
  categoryName: (product: Product) => string;
  onOpen: (product: Product) => void;
  /** Rows that just changed after a save; they glow briefly. */
  flashIds?: Set<string>;
}

/** Table alternative to the product card grid. Clicking a row opens the same Product Summary. */
export default function ProductTable({ products, categoryName, onOpen, flashIds }: ProductTableProps) {
  return (
    <div className="overflow-x-auto rounded-lg border border-line bg-white">
      <table className="w-full text-base">
        <thead>
          <tr className="border-b border-line bg-canvas">
            <th className="whitespace-nowrap py-3 pl-4 text-left font-semibold text-ink-muted">Product</th>
            <th className="whitespace-nowrap py-3 text-left font-semibold text-ink-muted">Category</th>
            <th className="whitespace-nowrap px-3 py-3 text-right font-semibold text-ink-muted">Base Price</th>
            <th className="whitespace-nowrap px-3 py-3 text-right font-semibold text-ink-muted">Variants</th>
            <th className="whitespace-nowrap py-3 pl-6 pr-4 text-left font-semibold text-ink-muted">Status</th>
          </tr>
        </thead>
        <tbody>
          {products.map((product) => (
            <tr
              key={product.id}
              className={`cursor-pointer border-b border-line transition-colors last:border-0 hover:bg-canvas ${flashIds?.has(product.id) ? 'animate-flash' : ''}`}
              onClick={() => onOpen(product)}
            >
              <td className="py-3 pl-4">
                <button
                  type="button"
                  aria-haspopup="dialog"
                  data-product-id={product.id}
                  className="flex items-center gap-3 text-left font-medium text-ink-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
                  onClick={(e) => {
                    e.stopPropagation();
                    onOpen(product);
                  }}
                >
                  <VariantThumb url={product.imageUrl} />
                  <span className="[overflow-wrap:anywhere]">{product.name}</span>
                </button>
              </td>
              <td className="py-3 text-ink-secondary">{categoryName(product)}</td>
              <td className="px-3 py-3 text-right tabular-nums">₱{product.basePrice}</td>
              <td className="px-3 py-3 text-right tabular-nums">{product.variantCount ?? '—'}</td>
              <td className="py-3 pl-6 pr-4">
                <span
                  className={`rounded px-3 py-1 text-sm ${
                    product.isActive ? 'bg-success-light text-success' : 'bg-surface-hover text-ink-muted'
                  }`}
                >
                  {product.isActive ? 'Active' : 'Inactive'}
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
