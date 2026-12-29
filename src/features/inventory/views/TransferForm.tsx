import { useState } from 'react';
import { toast } from 'sonner';
import LoadingButton from '../../../shared/components/LoadingButton';
import Select from '../../../shared/components/Select';
import type { Transfer, TransferBranch, TransferInput } from '../models/transferTypes';
import { useTransferForm } from '../viewModels/useTransferForm';
import TransferItemPicker from './TransferItemPicker';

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
        <p className="mb-1 text-sm text-ink-secondary">Items to send</p>
        <TransferItemPicker form={form} />
      </div>

      <label className="block text-sm text-ink-secondary">
        Notes (optional)
        <input className={inputClass} value={form.notes} maxLength={500} onChange={(e) => form.setNotes(e.target.value)} />
      </label>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
        <div>
          <p className="text-sm font-medium text-ink-primary" aria-live="polite">
            {form.skuCount} {form.skuCount === 1 ? 'item' : 'items'}, {form.pieceCount} {form.pieceCount === 1 ? 'piece' : 'pieces'}
          </p>
          <p className="text-xs text-ink-muted">A draft does not change any stock. The stock leaves when you send it.</p>
        </div>
        <div className="flex gap-2">
          <button type="button" className="rounded-md border border-line px-4 py-2 text-ink-secondary hover:bg-canvas disabled:opacity-50" disabled={saving} onClick={onCancel}>Cancel</button>
          <LoadingButton loading={saving} loadingLabel="Saving…">Save draft</LoadingButton>
        </div>
      </div>
    </form>
  );
};

export default TransferForm;
