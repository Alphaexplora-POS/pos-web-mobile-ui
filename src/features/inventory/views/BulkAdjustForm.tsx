import { Fragment, useEffect, useMemo, useState } from 'react';
import { useResource, errorMessage } from '../../../shared/hooks/useResource';
import { toast } from 'sonner';
import LoadingButton from '../../../shared/components/LoadingButton';
import Select from '../../../shared/components/Select';
import ErrorState from '../../../shared/components/ErrorState';
import { SkeletonList } from '../../../shared/components/Skeletons';
import { sanitizeInteger } from '../../../shared/utils/numeric';
import VariantThumb from '../../products/views/VariantThumb';
import { fetchProductVariantStock } from '../models/inventoryApi';
import type { InventoryAdjustAction, InventoryBulkAdjustInput, VariantBranchStock } from '../models/inventoryTypes';
import { stockClass } from './stockLevel';

interface BulkAdjustFormProps {
  /** Products whose variants are listed. */
  productIds: string[];
  /** Limit the list to these variants (e.g. one row's Adjust button). Omit for every variant. */
  variantIds?: string[];
  branches: { id: string; name: string }[];
  defaultBranchId: string | null;
  canPickBranch: boolean;
  reasonCodes: { id: string; name: string }[];
  /** The signed-in person; the server saves the change under them. */
  performedByName: string;
  onSubmit: (input: InventoryBulkAdjustInput) => Promise<void>;
  onDone: () => void;
}

const ACTIONS: { value: InventoryAdjustAction; label: string }[] = [
  { value: 'stock_in', label: 'Stock In (add)' },
  { value: 'stock_out', label: 'Stock Out (remove)' },
  { value: 'adjustment', label: 'Set Quantity (exact count)' },
];

const nextQuantity = (action: InventoryAdjustAction, current: number, qty: number) =>
  action === 'stock_in' ? current + qty : action === 'stock_out' ? current - qty : qty;

export default function BulkAdjustForm({
  productIds,
  variantIds,
  branches,
  defaultBranchId,
  canPickBranch,
  reasonCodes,
  performedByName,
  onSubmit,
  onDone,
}: BulkAdjustFormProps) {
  const [branchId, setBranchId] = useState(defaultBranchId ?? (branches.length === 1 ? branches[0].id : ''));
  const [action, setAction] = useState<InventoryAdjustAction>('stock_in');
  const [reasonId, setReasonId] = useState('');
  const [notes, setNotes] = useState('');
  const [quantities, setQuantities] = useState<Record<string, string>>({});
  /** Batch number and expiry date of what comes in, per variant. */
  const [batches, setBatches] = useState<Record<string, { batchNumber?: string; expiryDate?: string }>>({});
  const [setAllValue, setSetAllValue] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!branchId && defaultBranchId) setBranchId(defaultBranchId);
    else if (!branchId && branches.length === 1) setBranchId(branches[0].id);
  }, [branchId, defaultBranchId, branches]);

  const productKey = productIds.join(',');
  // All visible branches, so switching the branch updates "Now" without refetching.
  // staleTime 0: show the saved copy at once but always re-check current stock.
  const query = useResource(
    `/inventory/products/variants?ids=${productKey}&branch=`,
    () => fetchProductVariantStock(productIds),
    { staleTime: 0 },
  );
  const data = query.data ?? null;
  const loadError = errorMessage(query.error);

  const groups = useMemo(() => {
    if (!data) return [];
    const only = variantIds ? new Set(variantIds) : null;
    return data.products
      .map((p) => ({ product: p, variants: p.variants.filter((v) => !only || only.has(v.id)) }))
      .filter((g) => g.variants.length > 0);
  }, [data, variantIds]);
  const allVariants = useMemo(() => groups.flatMap((g) => g.variants), [groups]);

  const currentQty = (variantId: string) => {
    const v = allVariants.find((x) => x.id === variantId);
    return v?.stocks.find((s) => s.branchId === branchId)?.quantity ?? 0;
  };

  const reorderPoint = (v: { stocks: VariantBranchStock[] }) => v.stocks.find((s) => s.branchId === branchId)?.reorderPoint;

  const tracked = useMemo(
    () => new Set(groups.filter((g) => g.product.trackExpiry).flatMap((g) => g.variants.map((v) => v.id))),
    [groups],
  );
  /** More of something with an expiry date: which batch is it? */
  const needsExpiry = (variantId: string) => {
    const raw = quantities[variantId] ?? '';
    const current = currentQty(variantId);
    return tracked.has(variantId) && branchId !== '' && raw !== '' && nextQuantity(action, current, Number(raw)) > current;
  };

  const filled = allVariants.filter((v) => (quantities[v.id] ?? '') !== '');

  const fail = (msg: string) => {
    setError(msg);
    toast.error(msg);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!branchId) return fail('Select a branch');
    if (!reasonId) return fail('Select a reason');
    if (filled.length === 0) return fail('Enter a quantity for at least one variant');
    for (const v of filled) {
      const qty = Number(quantities[v.id]);
      if (action !== 'adjustment' && qty <= 0) return fail(`Quantity for ${v.sku} must be more than 0`);
      if (action === 'stock_out' && qty > currentQty(v.id)) {
        return fail(`Only ${currentQty(v.id)} of ${v.sku} in stock at this branch`);
      }
      if (needsExpiry(v.id) && !batches[v.id]?.expiryDate) return fail(`Enter the expiry date of ${v.sku}`);
    }
    setError(null);
    setSubmitting(true);
    try {
      await onSubmit({
        branchId,
        action,
        reasonId,
        notes: notes.trim() || undefined,
        items: filled.map((v) => ({
          productVariantId: v.id,
          quantity: Number(quantities[v.id]),
          ...(needsExpiry(v.id) ? { batchNumber: batches[v.id]?.batchNumber?.trim() || undefined, expiryDate: batches[v.id]?.expiryDate } : {}),
        })),
      });
      onDone();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to adjust stock';
      setError(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  if (loadError) return <ErrorState message={loadError} onRetry={() => void query.refetch()} />;

  return (
    <form onSubmit={submit} className="space-y-4">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {canPickBranch ? (
          <div>
            <label className="block text-sm text-ink-secondary">Branch</label>
            <Select
              value={branchId}
              onChange={setBranchId}
              options={branches.map((b) => ({ value: b.id, label: b.name }))}
              placeholder="Select branch"
              className="mt-1 w-full"
            />
          </div>
        ) : (
          <div>
            <span className="block text-sm text-ink-secondary">Branch</span>
            <p className="mt-1 py-2 font-medium text-ink-primary">{branches.find((b) => b.id === branchId)?.name ?? '—'}</p>
          </div>
        )}
        <div>
          <label className="block text-sm text-ink-secondary">Action</label>
          <Select value={action} onChange={setAction} options={ACTIONS} className="mt-1 w-full" />
        </div>
        <div>
          <label className="block text-sm text-ink-secondary">Reason</label>
          <Select
            value={reasonId}
            onChange={setReasonId}
            options={reasonCodes.map((r) => ({ value: r.id, label: r.name }))}
            placeholder="Select reason"
            className="mt-1 w-full"
          />
        </div>
        <div>
          <label className="block text-sm text-ink-secondary">Notes</label>
          <input
            value={notes}
            maxLength={500}
            onChange={(e) => setNotes(e.target.value)}
            className="mt-1 w-full rounded-md border border-line px-3 py-2"
          />
        </div>
      </div>

      {allVariants.length > 1 && (
        <div className="flex flex-wrap items-end gap-2 rounded-lg border border-line bg-canvas p-3">
          <div>
            <label htmlFor="bulk-set-all" className="block text-sm text-ink-secondary">Set all to</label>
            <input
              id="bulk-set-all"
              type="number"
              min="0"
              step="1"
              inputMode="numeric"
              value={setAllValue}
              onChange={(e) => setSetAllValue(sanitizeInteger(e.target.value))}
              className="mt-1 w-28 rounded-md border border-line bg-white px-3 py-2"
            />
          </div>
          <button
            type="button"
            className="rounded-md border border-brand px-3 py-2 text-sm font-medium text-brand transition-colors hover:bg-brand hover:text-white"
            onClick={() => setQuantities(Object.fromEntries(allVariants.map((v) => [v.id, setAllValue])))}
            disabled={setAllValue === ''}
          >
            Apply to all {allVariants.length}
          </button>
          <button
            type="button"
            className="rounded-md border border-line px-3 py-2 text-sm font-medium text-ink-secondary transition-colors hover:bg-white"
            onClick={() => setQuantities({})}
          >
            Clear
          </button>
          <p className="basis-full text-xs text-ink-muted">Leave a row blank to skip it.</p>
        </div>
      )}

      {!data ? (
        <SkeletonList />
      ) : groups.length === 0 ? (
        <p className="rounded-lg border border-line p-4 text-sm text-ink-muted">
          No variants to adjust. Add variants in SKU management first.
        </p>
      ) : (
        <div className="max-h-[45vh] overflow-y-auto rounded-lg border border-line">
          {groups.map(({ product, variants }) => (
            <div key={product.id}>
              {groups.length > 1 && (
                <div className="sticky top-0 z-10 border-b border-line bg-canvas px-3 py-2 text-sm font-semibold text-ink-primary">
                  {product.name}
                </div>
              )}
              <table className="w-full table-fixed text-sm">
                <colgroup>
                  <col />
                  <col className="w-11 sm:w-16" />
                  <col className="w-20 sm:w-28" />
                  <col className="w-14 sm:w-20" />
                </colgroup>
                <thead className="sr-only">
                  <tr>
                    <th>Variant</th>
                    <th>Current</th>
                    <th>Quantity</th>
                    <th>New</th>
                  </tr>
                </thead>
                <tbody>
                  {variants.map((v) => {
                    const raw = quantities[v.id] ?? '';
                    const cur = branchId ? currentQty(v.id) : null;
                    const next = raw === '' || cur === null ? null : nextQuantity(action, cur, Number(raw));
                    return (
                      <Fragment key={v.id}>
                      <tr className={needsExpiry(v.id) ? '' : 'border-b border-line last:border-0'}>
                        <td className="px-3 py-2">
                          <div className="flex items-center gap-2">
                            <VariantThumb url={v.imageUrl} size="sm" />
                            <div className="min-w-0">
                              <p className="font-medium text-ink-primary [overflow-wrap:anywhere]">
                                {v.label}
                                {!v.isActive && <span className="ml-2 text-xs font-normal text-ink-muted">(inactive)</span>}
                              </p>
                              <p className="text-xs text-ink-muted [overflow-wrap:anywhere]">{v.sku}</p>
                            </div>
                          </div>
                        </td>
                        <td className="whitespace-nowrap px-2 py-2 text-right">
                          <span className="block text-xs text-ink-muted">Now</span>
                          <span className={`tabular-nums ${cur === null ? 'text-ink-muted' : stockClass(cur, reorderPoint(v))}`}>{cur ?? '—'}</span>
                        </td>
                        <td className="px-2 py-2">
                          <input
                            type="number"
                            min="0"
                            step="1"
                            inputMode="numeric"
                            aria-label={`Quantity for ${v.sku}`}
                            value={raw}
                            placeholder="—"
                            onChange={(e) => setQuantities((q) => ({ ...q, [v.id]: sanitizeInteger(e.target.value) }))}
                            className="w-full rounded-md border border-line px-2 py-1.5 text-right sm:w-24"
                          />
                        </td>
                        <td className="whitespace-nowrap px-3 py-2 text-right">
                          <span className="block text-xs text-ink-muted">After</span>
                          <span className={`tabular-nums ${next === null ? 'text-ink-muted' : next < 0 ? 'font-semibold text-error' : 'font-semibold text-ink-primary'}`}>
                            {next ?? '—'}
                          </span>
                        </td>
                      </tr>
                      {needsExpiry(v.id) && (
                        <tr className="border-b border-line last:border-0">
                          <td colSpan={4} className="px-3 pb-3">
                            <div className="flex flex-wrap justify-end gap-3">
                              <label className="text-xs text-ink-muted">
                                Batch no. (optional)
                                <input
                                  value={batches[v.id]?.batchNumber ?? ''}
                                  maxLength={60}
                                  onChange={(e) => setBatches((b) => ({ ...b, [v.id]: { ...b[v.id], batchNumber: e.target.value } }))}
                                  className="mt-1 block w-36 rounded-md border border-line px-2 py-1.5 text-sm text-ink-primary"
                                />
                              </label>
                              <label className="text-xs text-ink-muted">
                                Expiry date
                                <input
                                  type="date"
                                  value={batches[v.id]?.expiryDate ?? ''}
                                  onChange={(e) => setBatches((b) => ({ ...b, [v.id]: { ...b[v.id], expiryDate: e.target.value } }))}
                                  className="mt-1 block w-40 rounded-md border border-line px-2 py-1.5 text-sm text-ink-primary"
                                />
                              </label>
                            </div>
                          </td>
                        </tr>
                      )}
                      </Fragment>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ))}
        </div>
      )}

      <p className="text-sm text-ink-muted">Performed by: {performedByName || '—'}</p>
      {error && <p className="text-sm text-error">{error}</p>}
      <LoadingButton loading={submitting} loadingLabel="Saving…" disabled={!data || filled.length === 0}>
        {filled.length > 1 ? `Apply to ${filled.length} variants` : 'Apply Adjustment'}
      </LoadingButton>
    </form>
  );
}
