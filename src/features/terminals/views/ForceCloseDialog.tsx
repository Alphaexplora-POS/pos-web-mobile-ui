import { useState } from 'react';
import { toast } from 'sonner';
import LoadingButton from '../../../shared/components/LoadingButton';
import Select from '../../../shared/components/Select';
import type { ShiftReason, TerminalStatus } from '../models/terminalTypes';

interface ForceCloseDialogProps {
  status: Pick<TerminalStatus, 'name' | 'cashier'>;
  reasons: ShiftReason[];
  onConfirm: (reasonCodeId: string) => Promise<boolean>;
  onClose: () => void;
}

/** Callflow 3.7b: close a shift the cashier left open (device died, left without closing). */
const ForceCloseDialog: React.FC<ForceCloseDialogProps> = ({ status, reasons, onConfirm, onClose }) => {
  const [reasonId, setReasonId] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reasonId) return void toast.error('Please choose a reason');
    setSubmitting(true);
    try {
      if (await onConfirm(reasonId)) onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form className="space-y-4" onSubmit={submit}>
      <p className="text-sm text-ink-secondary">
        Force-close <span className="font-semibold">{status.cashier ?? 'this'}</span>'s shift on {status.name}? The shift ends now
        and is marked as force-closed with your name. No cash count is recorded, so the drawer is counted at the end-of-day
        reading.
      </p>
      <div>
        <label className="block text-sm text-ink-secondary">Reason</label>
        <Select
          value={reasonId}
          onChange={setReasonId}
          placeholder={reasons.length ? 'Choose a reason' : 'No reasons available'}
          options={reasons.map((r) => ({ value: r.id, label: r.label }))}
          disabled={!reasons.length}
          className="mt-1 w-full"
        />
      </div>
      <div className="flex justify-end gap-3 pt-2">
        <button type="button" onClick={onClose} className="px-4 py-2 rounded-md border border-line text-ink-secondary hover:bg-canvas">
          Cancel
        </button>
        <LoadingButton loading={submitting} loadingLabel="Closing..." disabled={!reasonId}>
          Force-close shift
        </LoadingButton>
      </div>
    </form>
  );
};

export default ForceCloseDialog;
