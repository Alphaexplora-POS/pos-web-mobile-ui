import { useEffect, useState } from 'react';
import ErrorState from '../../../shared/components/ErrorState';
import TableEmptyState from '../../../shared/components/TableEmptyState';
import { SkeletonTable } from '../../../shared/components/Skeletons';
import VariantThumb from '../../products/views/VariantThumb';
import { fetchProductVariantStock } from '../models/inventoryApi';
import type { ProductVariantStock } from '../models/inventoryTypes';
import { stockClass } from './stockLevel';

interface InventoryProductDetailProps {
  productId: string;
  /** Selected branch filter; null = all branches (one column per branch). */
  branchId: string | null;
  reloadKey: number;
  onBack: () => void;
  /** Open the adjust form for these variants (all variants when omitted). */
  onAdjust: (variantIds?: string[]) => void;
}

const secondaryBtn = 'rounded-md border border-line px-4 py-2 text-sm font-medium text-ink-secondary transition-colors hover:bg-canvas disabled:cursor-not-allowed disabled:opacity-50';

/** Stock for every variant of one product, with per-variant and multi-variant adjust. */
export default function InventoryProductDetail({ productId, branchId, reloadKey, onBack, onAdjust }: InventoryProductDetailProps) {
  const [data, setData] = useState<ProductVariantStock | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [retryKey, setRetryKey] = useState(0);
  const [selected, setSelected] = useState<Set<string>>(new Set());

  useEffect(() => {
    let cancelled = false;
    setError(null);
    fetchProductVariantStock([productId], branchId ?? undefined)
      .then((d) => !cancelled && setData(d))
      .catch((e) => !cancelled && setError(e instanceof Error ? e.message : 'Failed to load product stock'));
    return () => {
      cancelled = true;
    };
  }, [productId, branchId, reloadKey, retryKey]);

  useEffect(() => setSelected(new Set()), [productId, branchId, reloadKey]);

  const product = data?.products[0];
  const branches = data?.branches ?? [];
  const perBranch = branches.length > 1;
  const variants = product?.variants ?? [];
  const allSelected = variants.length > 0 && variants.every((v) => selected.has(v.id));
  const total = variants.reduce((sum, v) => sum + v.totalQuantity, 0);

  const toggle = (id: string) =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  return (
    <div className="rounded-lg border border-line bg-white p-6">
      <button
        className="mb-3 inline-flex items-center gap-1.5 rounded-md border-2 border-brand bg-brand-light px-4 py-2 text-sm font-semibold text-brand transition-colors hover:bg-brand hover:text-white"
        onClick={onBack}
      >
        ← Back to Inventory
      </button>

      {error ? (
        <ErrorState message={error} onRetry={() => setRetryKey((k) => k + 1)} />
      ) : (
        <>
          <div className="mb-4 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <div className="flex items-center gap-3">
              {product && <VariantThumb url={product.imageUrl} />}
              <div>
                <h2 className="text-lg font-semibold text-ink-primary">{product?.name ?? 'Loading…'}</h2>
                <p className="text-xs text-ink-muted">
                  {product ? `${product.categoryName} · ${variants.length} variant${variants.length === 1 ? '' : 's'} · ` : ''}
                  {product && (
                    <>
                      On hand{' '}
                      <span className={stockClass(total)}>{total}</span>
                      {branchId ? '' : ' across all branches'}
                    </>
                  )}
                </p>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                className={secondaryBtn}
                disabled={selected.size === 0}
                onClick={() => onAdjust([...selected])}
              >
                Adjust selected{selected.size ? ` (${selected.size})` : ''}
              </button>
              <button
                type="button"
                className="rounded-md bg-brand px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-brand-dark disabled:cursor-not-allowed disabled:opacity-50"
                disabled={variants.length === 0}
                onClick={() => onAdjust()}
              >
                Adjust all variants
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            {!data ? (
              <SkeletonTable headers={['', 'Variant', 'SKU', 'On Hand', 'Status', 'Actions']} rows={4} />
            ) : variants.length === 0 ? (
              <TableEmptyState message="No variants yet. Add variants in Product Management to track stock." />
            ) : (
              <table className="w-full text-base">
                <thead>
                  <tr className="border-b border-line bg-canvas">
                    <th className="w-10 py-3 pl-4 text-left">
                      <input
                        type="checkbox"
                        checked={allSelected}
                        onChange={() => setSelected(allSelected ? new Set() : new Set(variants.map((v) => v.id)))}
                        aria-label="Select all variants"
                        className="h-4 w-4 accent-brand"
                      />
                    </th>
                    <th className="whitespace-nowrap py-3 text-left font-semibold text-ink-muted">Variant</th>
                    <th className="whitespace-nowrap py-3 text-left font-semibold text-ink-muted">SKU</th>
                    {perBranch &&
                      branches.map((b) => (
                        <th key={b.id} className="px-2 py-3 text-right font-semibold text-ink-muted">{b.name}</th>
                      ))}
                    <th className="px-2 py-3 text-right font-semibold text-ink-muted">{perBranch ? 'Total' : 'On Hand'}</th>
                    <th className="py-3 pl-4 text-left font-semibold text-ink-muted">Status</th>
                    <th className="py-3 pr-4 text-left font-semibold text-ink-muted">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {variants.map((v) => (
                    <tr
                      key={v.id}
                      className={`border-b border-line transition-colors last:border-0 hover:bg-canvas ${selected.has(v.id) ? 'bg-brand-light/40' : ''}`}
                    >
                      <td className="py-3 pl-4">
                        <input
                          type="checkbox"
                          checked={selected.has(v.id)}
                          onChange={() => toggle(v.id)}
                          aria-label={`Select ${v.label}`}
                          className="h-4 w-4 accent-brand"
                        />
                      </td>
                      <td className="py-3 font-medium text-ink-primary">
                        <div className="flex items-center gap-3">
                          <VariantThumb url={v.imageUrl} />
                          <span>{v.label}</span>
                        </div>
                      </td>
                      <td className="whitespace-nowrap py-3 pr-2">{v.sku}</td>
                      {perBranch &&
                        v.stocks.map((s) => (
                          <td key={s.branchId} className={`px-2 py-3 text-right tabular-nums ${stockClass(s.quantity)}`}>{s.quantity}</td>
                        ))}
                      <td className={`px-2 py-3 text-right tabular-nums ${stockClass(v.totalQuantity)}`}>{v.totalQuantity}</td>
                      <td className="py-3 pl-4">
                        <span className={`rounded px-3 py-1 text-sm ${v.isActive ? 'bg-success-light text-success' : 'bg-surface-hover text-ink-muted'}`}>
                          {v.isActive ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td className="py-3 pr-4">
                        <button
                          type="button"
                          className="rounded-md border border-line px-4 py-1.5 text-sm text-ink-secondary transition-colors hover:bg-canvas"
                          onClick={() => onAdjust([v.id])}
                        >
                          Adjust
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </>
      )}
    </div>
  );
}
