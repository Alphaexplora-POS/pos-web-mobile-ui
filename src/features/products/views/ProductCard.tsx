import { useState } from 'react';
import type { Product } from '../models/productTypes';

interface ProductCardProps {
  product: Product;
  categoryName: string;
  onOpen: () => void;
}

export default function ProductCard({ product, categoryName, onOpen }: ProductCardProps) {
  const [failedImageUrl, setFailedImageUrl] = useState<string | null>(null);
  const imageUrl = product.imageUrl;

  return (
    <button
      type="button"
      aria-haspopup="dialog"
      data-product-id={product.id}
      onClick={onOpen}
      className="group flex h-full w-full flex-col overflow-hidden rounded-lg border border-line bg-white text-left transition-colors hover:border-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2"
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
        <span className="text-xs text-ink-muted [overflow-wrap:anywhere]">{categoryName}</span>
        <span className="mt-auto pt-1 text-sm font-semibold tabular-nums text-ink-primary">₱{product.basePrice}</span>
      </span>
    </button>
  );
}
