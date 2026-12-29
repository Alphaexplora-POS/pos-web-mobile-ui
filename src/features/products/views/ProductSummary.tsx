import VariantThumb from './VariantThumb';
import { useEffect, useRef } from 'react';
import { variantName } from '../models/productTypes';
import type { Product, ProductAttribute, ProductVariant } from '../models/productTypes';
import Drawer from '../../../shared/components/Drawer';
import ErrorState from '../../../shared/components/ErrorState';
import { SkeletonList } from '../../../shared/components/Skeletons';

interface ProductSummaryProps {
  product: Product;
  categoryName: string;
  variants: ProductVariant[];
  attributes: ProductAttribute[];
  variantsLoading: boolean;
  attributesLoading: boolean;
  variantsError?: string;
  attributesError?: string;
  onRetry: () => void;
  onClose: () => void;
  onViewVariants: () => void;
  onViewAttributes: () => void;
  onEditProduct?: () => void;
  onAddVariant?: () => void;
  onAddAttribute?: () => void;
}

const secondaryAction = 'rounded-md border border-line px-3 py-2 text-sm font-medium text-ink-secondary transition-colors hover:bg-canvas';
const primaryAction = 'rounded-md bg-brand px-3 py-2 text-sm font-medium text-white transition-colors hover:bg-brand-dark';

export default function ProductSummary({
  product,
  categoryName,
  variants,
  attributes,
  variantsLoading,
  attributesLoading,
  variantsError,
  attributesError,
  onRetry,
  onClose,
  onViewVariants,
  onViewAttributes,
  onEditProduct,
  onAddVariant,
  onAddAttribute,
}: ProductSummaryProps) {
  const headingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    headingRef.current?.focus({ preventScroll: true });
  }, []);

  return (
    <Drawer title="Product Summary" onClose={onClose}>
      <div className="space-y-6">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 ref={headingRef} tabIndex={-1} className="break-words text-lg font-semibold text-ink-primary outline-none">
              {product.name}
            </h3>
            <p className="mt-1 text-sm text-ink-muted">{categoryName}</p>
          </div>
          <span className={`shrink-0 rounded px-2 py-1 text-xs font-medium ${
            product.isActive ? 'bg-success-light text-brand-dark' : 'bg-surface-hover text-ink-muted'
          }`}>
            {product.isActive ? 'Active' : 'Inactive'}
          </span>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-line bg-canvas p-3">
          <dl className="flex gap-6">
            <div>
              <dt className="text-xs text-ink-muted">Base Price</dt>
              <dd className="mt-1 text-sm font-semibold tabular-nums text-ink-primary">₱{product.basePrice}</dd>
            </div>
            <div>
              <dt className="text-xs text-ink-muted">Ref</dt>
              <dd className="mt-1 text-sm font-semibold text-ink-primary">{product.id.slice(0, 6).toUpperCase()}</dd>
            </div>
          </dl>
          {onEditProduct && (
            <button type="button" className={secondaryAction} onClick={onEditProduct}>Edit Product</button>
          )}
        </div>

        <section className="space-y-3 border-t border-line pt-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h4 className="text-sm font-semibold text-ink-primary">
              Variants{!variantsLoading && !variantsError && <span className="ml-2 font-normal text-ink-muted">({variants.length})</span>}
            </h4>
            <div className="flex flex-wrap gap-2">
              <button type="button" className={secondaryAction} onClick={onViewVariants}>View variants</button>
              {onAddVariant && (
                <button type="button" className={primaryAction} onClick={onAddVariant}>Add Variant</button>
              )}
            </div>
          </div>
          {variantsLoading ? (
            <SkeletonList />
          ) : variantsError ? (
            <ErrorState message={variantsError} onRetry={onRetry} />
          ) : variants.length === 0 ? (
            <p className="text-sm text-ink-muted">No variants yet</p>
          ) : (
            <ul className="divide-y divide-line rounded-lg border border-line">
              {variants.slice(0, 4).map((variant) => (
                <li key={variant.id} className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 px-3 py-2">
                  <span className="flex items-center gap-2 break-all text-sm font-medium text-ink-primary">
                    <VariantThumb url={variant.imageUrl} size="sm" />
                    {variantName(variant)}
                  </span>
                  <span className="break-all text-xs text-ink-muted">{variant.sku}</span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="space-y-3 border-t border-line pt-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h4 className="text-sm font-semibold text-ink-primary">
              Details{!attributesLoading && !attributesError && <span className="ml-2 font-normal text-ink-muted">({attributes.length})</span>}
            </h4>
            <div className="flex flex-wrap gap-2">
              <button type="button" className={secondaryAction} onClick={onViewAttributes}>View details</button>
              {onAddAttribute && (
                <button type="button" className={primaryAction} onClick={onAddAttribute}>Add Detail</button>
              )}
            </div>
          </div>
          {attributesLoading ? (
            <SkeletonList />
          ) : attributesError ? (
            <ErrorState message={attributesError} onRetry={onRetry} />
          ) : attributes.length === 0 ? (
            <p className="text-sm text-ink-muted">No details yet, such as material or origin</p>
          ) : (
            <ul className="divide-y divide-line rounded-lg border border-line">
              {attributes.slice(0, 4).map((attribute) => (
                <li key={attribute.id} className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 px-3 py-2 text-sm [overflow-wrap:anywhere]">
                  <span className="font-medium text-ink-primary">{attribute.attributeKey}</span>
                  <span className="text-ink-secondary">{attribute.attributeValue}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </Drawer>
  );
}
