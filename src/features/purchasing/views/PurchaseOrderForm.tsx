import { useMemo, useState } from 'react';
import { toast } from 'sonner';
import Select from '../../../shared/components/Select';
import LoadingButton from '../../../shared/components/LoadingButton';
import Spinner from '../../../shared/components/Spinner';
import { formatCurrency } from '../../../shared/utils/formatCurrency';
import { sanitizeDecimal } from '../../../shared/utils/numeric';
import type { Branch } from '../../../shared/models/branchTypes';
import type { CreatePurchaseOrderInput, VariantOption } from '../models/purchaseOrderTypes';
import { useOrderLines, type OrderLine } from '../viewModels/useOrderLines';

interface PurchaseOrderFormProps {
  branches: Branch[];
  /** Fixed branch for branch managers; owners / area managers pick one. */
  lockedBranchId?: string | null;
  /** Start with the low stock items of this branch. */
  reorderBranchId?: string | null;
  options: VariantOption[];
  optionsLoading: boolean;
  onSubmit: (input: CreatePurchaseOrderInput) => Promise<void>;
  onDone: () => void;
}

const inputClass = 'mt-1 w-full rounded-md border border-line px-3 py-2 text-sm';

const PurchaseOrderForm: React.FC<PurchaseOrderFormProps> = ({ branches, lockedBranchId, reorderBranchId, options, optionsLoading, onSubmit, onDone }) => {
  const [branchId, setBranchId] = useState(lockedBranchId ?? reorderBranchId ?? '');
  const [supplierName, setSupplierName] = useState('');
  const [expectedDate, setExpectedDate] = useState('');
  const [notes, setNotes] = useState('');
  const { lines, patchLine, addLine, removeLine, branchChanged, addLowStock, adding, message } = useOrderLines(options, branchId, Boolean(reorderBranchId));
  const [submitting, setSubmitting] = useState(false);

  const total = useMemo(
    () => lines.reduce((sum, l) => sum + (Number(l.qty) || 0) * (Number(l.unitCost) || 0), 0),
    [lines],
  );

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!branchId) return void toast.error('Please choose a branch');
    if (lines.some((l) => !l.optionKey)) return void toast.error('Choose a product for every row');
    const byKey = new Map(options.map((o) => [o.key, o]));
    const items = lines.map((l) => {
      const opt = byKey.get(l.optionKey);
      const pack = opt?.packs.find((p) => p.name === l.pack);
      return {
        productVariantId: opt?.productVariantId ?? undefined,
        productId: opt?.productVariantId ? undefined : opt?.productId,
        expectedQty: Number(l.qty),
        unitCost: Number(l.unitCost),
        ...(pack ? { packSize: pack.size, packName: pack.name } : {}),
      };
    });
    if (items.some((i) => !Number.isInteger(i.expectedQty) || i.expectedQty < 1)) {
      return void toast.error('Quantities must be whole numbers of at least 1');
    }
    if (lines.some((l) => l.unitCost === '')) return void toast.error('Enter the cost of every row, 0 if it was free');
    if (items.some((i) => !Number.isFinite(i.unitCost) || i.unitCost < 0)) return void toast.error('Enter a valid cost for every row');
    if (new Set(lines.map((l) => l.optionKey)).size !== lines.length) {
      return void toast.error('Each product can only appear once per order');
    }
    setSubmitting(true);
    try {
      await onSubmit({
        branchId,
        supplierName: supplierName.trim() || undefined,
        expectedDate: expectedDate || undefined,
        notes: notes.trim() || undefined,
        items,
      });
      onDone();
    } catch {
      /* the API client already showed the error toast */
    } finally {
      setSubmitting(false);
    }
  };

  const packsOf = (l: OrderLine) => options.find((o) => o.key === l.optionKey)?.packs ?? [];
  const takenKeys = new Set(lines.map((l) => l.optionKey).filter(Boolean));

  return (
    <form className="space-y-4" onSubmit={submit}>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div>
          <label className="block text-sm text-ink-secondary">Branch</label>
          <Select
            value={branchId}
            onChange={(id) => {
              if (id !== branchId) branchChanged();
              setBranchId(id);
            }}
            options={branches.map((b) => ({ value: b.id, label: b.name }))}
            placeholder="Select branch"
            disabled={Boolean(lockedBranchId)}
            className="mt-1 w-full"
          />
        </div>
        <div>
          <label className="block text-sm text-ink-secondary">Supplier</label>
          <input className={inputClass} placeholder="Supplier name" value={supplierName} maxLength={160} onChange={(e) => setSupplierName(e.target.value)} />
        </div>
        <div>
          <label className="block text-sm text-ink-secondary">Expected delivery date</label>
          <input className={inputClass} type="date" value={expectedDate} onChange={(e) => setExpectedDate(e.target.value)} />
        </div>
        <div>
          <label className="block text-sm text-ink-secondary">Notes</label>
          <input className={inputClass} placeholder="Optional" value={notes} maxLength={1000} onChange={(e) => setNotes(e.target.value)} />
        </div>
      </div>

      <div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="flex items-center gap-2 text-sm font-semibold text-ink-primary">Items {optionsLoading && <Spinner />}</h3>
          <button
            type="button"
            className="rounded-md border border-brand px-3 py-1.5 text-sm font-medium text-brand transition-colors hover:bg-brand hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
            disabled={!branchId || optionsLoading || adding}
            title={branchId ? 'Fills in what is at or below its reorder point' : 'Choose a branch first'}
            onClick={() => void addLowStock()}
          >
            {adding ? 'Checking the stock…' : 'Add low stock items'}
          </button>
        </div>
        {message && <p role="status" className="mt-2 rounded-md bg-canvas px-3 py-2 text-sm text-ink-secondary">{message}</p>}
        {!optionsLoading && options.length === 0 && (
          <p className="mt-1 text-xs text-ink-muted">No products yet. Add products in SKU management first.</p>
        )}
        <div className="mt-2 space-y-2">
          {lines.map((l) => (
            <div key={l.key} className="grid grid-cols-12 items-start gap-2">
              <div className="col-span-12 md:col-span-6">
                <Select
                  value={l.optionKey}
                  onChange={(v) => patchLine(l.key, { optionKey: v, pack: '', hint: undefined })}
                  options={options.map((o) => ({ value: o.key, label: o.label, disabled: takenKeys.has(o.key) && o.key !== l.optionKey }))}
                  placeholder="Select product"
                  disabled={optionsLoading}
                  className="w-full"
                />
                {l.hint && <p className="mt-1 text-xs text-ink-muted">{l.hint}</p>}
                {packsOf(l).length > 0 && (
                  <div role="group" aria-label="Ordered by" className="mt-1.5 flex flex-wrap gap-1.5">
                    {[{ name: '', size: 1 }, ...packsOf(l)].map((p) => (
                      <button
                        key={p.name}
                        type="button"
                        aria-pressed={l.pack === p.name}
                        onClick={() => patchLine(l.key, { pack: p.name })}
                        className={`rounded-full border px-3 py-0.5 text-xs font-medium ${
                          l.pack === p.name ? 'border-brand bg-brand text-white' : 'border-line text-ink-secondary hover:bg-canvas'
                        }`}
                      >
                        {p.name ? `${p.name} of ${p.size}` : 'Piece'}
                      </button>
                    ))}
                  </div>
                )}
              </div>
              <input
                className={`${inputClass} col-span-5 md:col-span-2 mt-0`}
                inputMode="numeric"
                placeholder={l.pack ? `How many (${l.pack.toLowerCase()})` : 'Qty'}
                aria-label="Quantity"
                value={l.qty}
                onChange={(e) => patchLine(l.key, { qty: e.target.value.replace(/\D/g, '') })}
              />
              <input
                className={`${inputClass} col-span-5 md:col-span-3 mt-0`}
                inputMode="decimal"
                placeholder={l.pack ? `Cost per ${l.pack.toLowerCase()}` : 'Unit cost'}
                aria-label="Unit cost"
                value={l.unitCost}
                onChange={(e) => patchLine(l.key, { unitCost: sanitizeDecimal(e.target.value) })}
              />
              <button
                type="button"
                className="col-span-2 md:col-span-1 rounded-md border border-line py-2 text-sm text-ink-muted hover:bg-canvas disabled:opacity-40"
                onClick={() => removeLine(l.key)}
                disabled={lines.length === 1}
                aria-label="Remove item"
                title="Remove item"
              >
                ✕
              </button>
            </div>
          ))}
        </div>
        <button
          type="button"
          className="mt-3 rounded-md border border-line px-3 py-1.5 text-sm font-medium text-ink-secondary hover:bg-canvas"
          onClick={addLine}
        >
          + Add item
        </button>
      </div>

      <div className="flex items-center justify-between border-t border-line pt-4">
        <p className="text-sm text-ink-secondary">
          Order total: <span className="font-semibold text-ink-primary">{formatCurrency(total)}</span>
        </p>
        <div className="flex gap-2">
          <button type="button" className="rounded-md border border-line px-4 py-2 text-ink-secondary hover:bg-canvas disabled:opacity-50" onClick={onDone} disabled={submitting}>
            Cancel
          </button>
          <LoadingButton loading={submitting} loadingLabel="Saving…">Save Purchase Order</LoadingButton>
        </div>
      </div>
    </form>
  );
};

export default PurchaseOrderForm;
