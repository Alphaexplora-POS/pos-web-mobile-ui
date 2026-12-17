import { useState } from 'react';
import type { InventoryProduct } from '../models/inventoryTypes';
import { ProductStockFlag, stockClass } from './stockLevel';

interface InventoryProductCardProps {
  product: InventoryProduct;
  selected: boolean;
  canSelect: boolean;
  onToggleSelect: () => void;
  onOpen: () => void;
}

/** Product card for Global Inventory, styled like the Product Management card. */
export default function InventoryProductCard({ product, selected, canSelect, onToggleSelect, onOpen }: InventoryProductCardProps) {
  const [failedImageUrl, setFailedImageUrl] = useState<string | null>(null);
  const imageUrl = product.imageUrl;

  return (
    <div
      className={`group relative flex h-full w-full flex-col overflow-hidden rounded-lg border bg-white transition-colors hover:border-brand ${
        selected ? 'border-brand ring-2 ring-brand' : 'border-line'
      }`}
    >
      {canSelect && (
        <label className="absolute right-2 top-2 z-10 flex h-8 w-8 cursor-pointer items-center justify-center rounded-md bg-white/90 shadow-sm">
          <input
            type="checkbox"
            checked={selected}
            onChange={onToggleSelect}
            aria-label={`Select ${product.name}`}
            className="h-4 w-4 accent-brand"
          />
        </label>
      )}
      <button
        type="button"
        onClick={onOpen}
        data-product-id={product.id}
        className="flex h-full w-full flex-col text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2"
      >
        <span className="relative block aspect-square w-full overflow-hidden border-b border-line bg-canvas">
          {imageUrl && imageUrl !== failedImageUrl ? (
            <img
              src={imageUrl}
              alt=""
              loading="lazy"
              decoding="async"
              onError={() => setFailedImageUrl(imageUrl)}
              className="h-full w-full object-cover motion-safe:transition-transform motion-safe:duration-200 motion-safe:group-hover:scale-[1.03]"
            />
          ) : (
            <span className="flex h-full flex-col items-center justify-center gap-2 text-xs font-medium text-ink-muted">
              <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="h-9 w-9">
                <rect x="3" y="3" width="18" height="18" rx="2" />
                <circle cx="8.5" cy="8.5" r="1.5" />
                <path d="m21 15-5-5L5 21" />
              </svg>
              No photo
            </span>
          )}
          <span className={`absolute left-3 top-3 rounded px-2 py-1 text-xs font-medium ${
            product.isActive ? 'bg-success-light text-brand-dark' : 'bg-surface-hover text-ink-muted'
          }`}>
            {product.isActive ? 'Active' : 'Inactive'}
          </span>
        </span>
        <span className="flex flex-1 flex-col gap-2 p-4">
          <span className="text-sm font-semibold leading-5 text-ink-primary [overflow-wrap:anywhere]">{product.name}</span>
          <span className="text-xs text-ink-muted [overflow-wrap:anywhere]">{product.categoryName}</span>
          <span className="mt-auto flex flex-wrap items-end justify-between gap-2 pt-1">
            <span>
              <span className="block text-xs text-ink-muted">
                On hand · {product.variantCount} variant{product.variantCount === 1 ? '' : 's'}
              </span>
              <span className={`text-lg tabular-nums ${stockClass(product.totalQuantity)}`}>{product.totalQuantity}</span>
            </span>
            <ProductStockFlag product={product} />
          </span>
        </span>
      </button>
    </div>
  );
}
