import { useState } from 'react';
import { toast } from 'sonner';
import LoadingButton from '../../../shared/components/LoadingButton';
import Select from '../../../shared/components/Select';
import VariantThumb from '../../products/views/VariantThumb';
import type { Transfer, TransferBranch, TransferInput } from '../models/transferTypes';
import { useTransferForm } from '../viewModels/useTransferForm';

interface TransferFormProps {
  branches: TransferBranch[];
  /** A branch manager sends from their own branch only. */
  lockedFromBranchId?: string | null;
  initial?: Transfer;
  onSubmit: (input: TransferInput) => Promise<void>;
  onCancel: () => void;
}

const inputClass = 'mt-1 w-full rounded-md border border-line px-3 py-2 text-sm';

const TransferForm: React.FC<TransferFormProps> = ({ branches, lockedFromBranchId, initial, onSubmit, onCancel }) => {
  const form = useTransferForm(initial, lockedFromBranchId);
  const [saving, setSaving] = useState(false);
  const chosen = new Set(form.lines.map((l) => l.productVariantId));
  const options = (except: string) => branches.filter((b) => b.id !== except).map((b) => ({ value: b.id, label: b.name }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const built = form.build();
    if ('problem' in built) return void toast.error(built.problem);
    setSaving(true);
    try {
      await onSubmit(built.input);
    } catch {
      /* the API client already showed the error */
    } finally {
      setSaving(false);
    }
  };

  return (
    <form className="space-y-4" onSubmit={submit}>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div>
          <span className="block text-sm text-ink-secondary">From</span>
          <Select value={form.fromBranchId} onChange={form.chooseFrom} options={options('')} placeholder="Branch that sends" disabled={Boolean(lockedFromBranchId)} className="mt-1 w-full" />
        </div>
        <div>
          <span className="block text-sm text-ink-secondary">To</span>
          <Select value={form.toBranchId} onChange={form.setToBranchId} options={options(form.fromBranchId)} placeholder="Branch that gets the items" className="mt-1 w-full" />
        </div>
      </div>

      <div>
        <label htmlFor="transfer-search" className="block text-sm text-ink-secondary">Add items</label>
        <input
          id="transfer-search"
          type="search"
          autoComplete="off"
          className={inputClass}
          disabled={!form.fromBranchId}
          placeholder={form.fromBranchId ? 'Search by product, SKU or barcode' : 'Choose the sending branch first'}
          value={form.search}
          onChange={(e) => form.setSearch(e.target.value)}
          onKeyDown={(e) => {
            if (e.key !== 'Enter') return;
            e.preventDefault(); // a scanner ends with Enter; one match is added right away
            if (!form.searching && form.results.length === 1) form.add(form.results[0]);
          }}
        />
        {form.search.trim() && (
          <div className="mt-2 max-h-56 divide-y divide-line overflow-y-auto rounded-md border border-line" aria-busy={form.searching}>
            {form.results.map((row) => (
              <button
                key={row.id}
                type="button"
                disabled={chosen.has(row.id)}
                className="flex w-full items-center gap-3 px-3 py-2 text-left text-sm hover:bg-canvas disabled:opacity-60"
                onClick={() => form.add(row)}
              >
                <VariantThumb url={row.imageUrl} size="sm" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-medium text-ink-primary">{form.nameOf(row)}</span>
                  <span className="block text-xs text-ink-muted">{row.sku}</span>
                </span>
                <span className={row.stock > 0 ? 'text-ink-secondary' : 'text-error'}>{row.stock} in stock</span>
                <span className="font-medium text-brand">{chosen.has(row.id) ? 'Added' : 'Add'}</span>
              </button>
            ))}
            {form.results.length === 0 && (
              <p className={`px-3 py-3 text-sm ${form.searchError ? 'text-error' : 'text-ink-muted'}`}>
                {form.searching ? 'Searching…' : form.searchError ? 'The search did not work. Please try again.' : 'Nothing matches your search'}
              </p>
            )}
          </div>
        )}
      </div>

      {form.lines.length > 0 && (
        <ul className="divide-y divide-line rounded-lg border border-line">
          {form.lines.map((line) => {
            const tooMany = line.stock !== null && Number(line.quantity) > line.stock;
            return (
              <li key={line.productVariantId} className="flex flex-wrap items-center gap-3 px-3 py-2 text-sm">
                <span className="min-w-0 flex-1">
                  <span className="block break-words font-medium text-ink-primary">{line.name}</span>
                  <span className={`block text-xs ${tooMany ? 'text-error' : 'text-ink-muted'}`}>
                    {line.sku}{line.stock !== null && ` · ${tooMany ? 'only ' : ''}${line.stock} in stock`}
                  </span>
                </span>
                <input
                  className="w-24 rounded-md border border-line px-2 py-1.5 text-right"
                  inputMode="numeric"
                  aria-label={`Quantity of ${line.name}`}
                  value={line.quantity}
                  onChange={(e) => form.setQuantity(line.productVariantId, e.target.value)}
                />
                <button type="button" className="rounded-md border border-line px-3 py-1.5 text-ink-muted hover:bg-canvas" aria-label={`Remove ${line.name}`} onClick={() => form.remove(line.productVariantId)}>
                  ✕
                </button>
              </li>
            );
          })}
        </ul>
      )}

      <label className="block text-sm text-ink-secondary">
        Notes (optional)
        <input className={inputClass} value={form.notes} maxLength={500} onChange={(e) => form.setNotes(e.target.value)} />
      </label>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
        <p className="text-xs text-ink-muted">A draft does not change any stock. The stock leaves when you send it.</p>
        <div className="flex gap-2">
          <button type="button" className="rounded-md border border-line px-4 py-2 text-ink-secondary hover:bg-canvas disabled:opacity-50" disabled={saving} onClick={onCancel}>Cancel</button>
          <LoadingButton loading={saving} loadingLabel="Saving…">Save draft</LoadingButton>
        </div>
      </div>
    </form>
  );
};

export default TransferForm;
