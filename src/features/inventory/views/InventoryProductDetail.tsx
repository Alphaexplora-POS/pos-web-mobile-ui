import { Fragment, useEffect, useState } from 'react';
import { useResource, errorMessage } from '../../../shared/hooks/useResource';
import ErrorState from '../../../shared/components/ErrorState';
import TableEmptyState from '../../../shared/components/TableEmptyState';
import { SkeletonTable } from '../../../shared/components/Skeletons';
import VariantThumb from '../../products/views/VariantThumb';
import { fetchProductVariantStock } from '../models/inventoryApi';
import Select from '../../../shared/components/Select';
import { MAX_COMPARED, rangeText, totalReorderPoint } from '../models/branchStock';
import type { VariantBranchStock } from '../models/inventoryTypes';
import { BranchSummary, stockClass } from './stockLevel';
import BranchStockList, { type BranchFilter } from './BranchStockList';

interface InventoryProductDetailProps {
  productId: string;
  /** Selected branch filter; null = all branches. */
  branchId: string | null;
  /** Branches shown side by side, each in its own column. */
  compared: string[];
  onCompare: (branchIds: string[]) => void;
  reloadKey: number;
  onBack: () => void;
  /** Open the adjust form for these variants (all variants when omitted), on this branch if one is given. */
  onAdjust: (variantIds?: string[], branchId?: string) => void;
  /** Open the reorder points of these variants (all variants when omitted). */
  onReorderPoints: (variantIds?: string[]) => void;
}

const secondaryBtn = 'rounded-md border border-line px-4 py-2 text-sm font-medium text-ink-secondary transition-colors hover:bg-canvas disabled:cursor-not-allowed disabled:opacity-50';

/** "20", "5 to 20" when the branches differ, or a dash when none is set. */
const reorderText = (stocks: VariantBranchStock[]): string => {
  const points = stocks.map((s) => s.reorderPoint);
  return points.some((p) => p > 0) ? rangeText(points) : '—';
};

/** Stock for every variant of one product, with per-variant and multi-variant adjust. */
export default function InventoryProductDetail({ productId, branchId, compared, onCompare, reloadKey, onBack, onAdjust, onReorderPoints }: InventoryProductDetailProps) {
  // Shows the saved copy instantly on revisit; refreshed after 30 s or right after a stock change.
  const query = useResource(
    `/inventory/products/variants?ids=${productId}&branch=${branchId ?? ''}`,
    () => fetchProductVariantStock([productId], branchId ?? undefined),
    { staleTime: 30_000 },
  );
  const data = query.data ?? null;
  const error = errorMessage(query.error);
  const [selected, setSelected] = useState<Set<string>>(new Set());

  /** The variant whose branches are listed. */
  const [openId, setOpenId] = useState<string | null>(null);
  const [filter, setFilter] = useState<BranchFilter>({ search: '', needsStockOnly: false });

  useEffect(() => setSelected(new Set()), [productId, branchId, reloadKey]);

  const product = data?.products[0];
  const branches = data?.branches ?? [];
  /** Each variant lists its branches; not needed when only one branch is shown. */
  const listed = branches.length > 1;
  const columns = listed ? branches.filter((b) => compared.includes(b.id)) : [];
  const showSummary = listed && columns.length === 0;
  const columnCount = 7 + columns.length + (showSummary ? 1 : 0);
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
        <ErrorState message={error} onRetry={() => void query.refetch()} />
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
                      {listed ? ` across ${branches.length} branches` : ''}
                    </>
                  )}
                </p>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                className={secondaryBtn}
                disabled={variants.length === 0}
                onClick={() => onReorderPoints(selected.size ? [...selected] : undefined)}
              >
                Reorder points{selected.size ? ` (${selected.size})` : ''}
              </button>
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

          {listed && variants.length > 0 && (
            <div className="mb-4 flex flex-wrap items-center gap-2">
              <span className="text-sm text-ink-secondary">Compare branches</span>
              {columns.map((b) => (
                <button
                  key={b.id}
                  type="button"
                  aria-label={`Remove ${b.name}`}
                  className="inline-flex items-center gap-1.5 rounded-md border border-brand bg-brand-light px-3 py-1.5 text-sm font-medium text-brand"
                  onClick={() => onCompare(columns.filter((c) => c.id !== b.id).map((c) => c.id))}
                >
                  {b.name} <span aria-hidden="true">×</span>
                </button>
              ))}
              {columns.length >= MAX_COMPARED ? (
                <span className="text-xs text-ink-muted">{MAX_COMPARED} is the most you can compare.</span>
              ) : columns.length < branches.length && (
                <Select
                  value=""
                  onChange={(id) => onCompare([...columns.map((c) => c.id), id])}
                  options={branches.filter((b) => !columns.includes(b)).map((b) => ({ value: b.id, label: b.name }))}
                  placeholder={columns.length ? 'Add another' : 'Choose a branch'}
                  className="w-52"
                />
              )}
              {columns.length > 0 && (
                <button type="button" className="px-2 py-1.5 text-sm text-ink-secondary hover:underline" onClick={() => onCompare([])}>Clear</button>
              )}
            </div>
          )}

          <div className="overflow-x-auto [container-type:inline-size]">
            {!data ? (
              <SkeletonTable headers={['', 'Variant', 'SKU', 'On Hand', 'Reorder at', 'Status', 'Actions']} rows={4} />
            ) : variants.length === 0 ? (
              <TableEmptyState message="No variants yet. Add variants in SKU management to track stock." />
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
                    {columns.map((b) => (
                      <th key={b.id} className="px-2 py-3 text-right font-semibold text-ink-muted">{b.name}</th>
                    ))}
                    <th className="px-2 py-3 text-right font-semibold text-ink-muted">{listed ? 'Total' : 'On Hand'}</th>
                    <th className="whitespace-nowrap px-2 py-3 text-right font-semibold text-ink-muted">Reorder at</th>
                    {showSummary && <th className="py-3 pl-4 text-left font-semibold text-ink-muted">Branches</th>}
                    <th className="py-3 pl-4 text-left font-semibold text-ink-muted">Status</th>
                    <th className="py-3 pr-4 text-left font-semibold text-ink-muted">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {variants.map((v) => {
                    const isOpen = listed && openId === v.id;
                    return (
                    <Fragment key={v.id}>
                    <tr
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
                          {listed ? (
                            <button
                              type="button"
                              aria-expanded={isOpen}
                              title={isOpen ? 'Hide the branches' : 'Show the branches'}
                              className="inline-flex items-center gap-2 text-left hover:text-brand"
                              onClick={() => setOpenId(isOpen ? null : v.id)}
                            >
                              {v.label}
                              <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2" className={`h-4 w-4 shrink-0 text-ink-muted transition-transform ${isOpen ? 'rotate-180' : ''}`}>
                                <path d="m5 8 5 5 5-5" />
                              </svg>
                            </button>
                          ) : (
                            <span>{v.label}</span>
                          )}
                        </div>
                      </td>
                      <td className="whitespace-nowrap py-3 pr-2">{v.sku}</td>
                      {columns.map((b) => {
                        const held = v.stocks.find((s) => s.branchId === b.id);
                        const quantity = held?.quantity ?? 0;
                        return <td key={b.id} className={`px-2 py-3 text-right tabular-nums ${stockClass(quantity, held?.reorderPoint)}`}>{quantity}</td>;
                      })}
                      <td className={`px-2 py-3 text-right tabular-nums ${stockClass(v.totalQuantity, totalReorderPoint(v.stocks))}`}>{v.totalQuantity}</td>
                      <td className="px-2 py-3 text-right tabular-nums text-ink-secondary">{reorderText(v.stocks)}</td>
                      {showSummary && <td className="py-3 pl-4"><BranchSummary stocks={v.stocks} /></td>}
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
                    {isOpen && (
                      <tr className="border-b border-line bg-canvas last:border-0">
                        <td colSpan={columnCount} className="py-3">
                          <BranchStockList variantLabel={v.label} stocks={v.stocks} filter={filter} onFilter={setFilter} onAdjust={(id) => onAdjust([v.id], id)} />
                        </td>
                      </tr>
                    )}
                    </Fragment>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        </>
      )}
    </div>
  );
}
