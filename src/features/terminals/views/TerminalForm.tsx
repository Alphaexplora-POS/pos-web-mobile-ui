import { useState } from 'react';
import { toast } from 'sonner';
import LoadingButton from '../../../shared/components/LoadingButton';
import type { Terminal } from '../models/terminalTypes';

interface TerminalFormProps {
  /** Set when editing an existing terminal; its branch cannot change. */
  initial?: Terminal;
  onSubmit: (data: { name: string; min: string; deviceId?: string }) => Promise<boolean>;
  onClose: () => void;
}

const MIN_RE = /^[A-Za-z0-9-]+$/;

/** Callflow 1.1: register a POS terminal with the BIR-issued MIN. */
const TerminalForm: React.FC<TerminalFormProps> = ({ initial, onSubmit, onClose }) => {
  const [name, setName] = useState(initial?.name ?? '');
  const [min, setMin] = useState(initial?.min ?? '');
  const [deviceId, setDeviceId] = useState(initial?.deviceId ?? '');
  const [submitting, setSubmitting] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedMin = min.trim();
    if (!name.trim()) return void toast.error('Please name the terminal');
    if (!trimmedMin || !MIN_RE.test(trimmedMin)) return void toast.error('Enter the BIR MIN (letters, numbers and dashes only)');
    setSubmitting(true);
    try {
      const ok = await onSubmit({
        name: name.trim(),
        min: trimmedMin,
        ...(!initial && deviceId.trim() ? { deviceId: deviceId.trim() } : {}),
      });
      if (ok) onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form className="space-y-4" onSubmit={submit}>
      <div>
        <label className="block text-sm text-ink-secondary">Terminal name</label>
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={80}
          placeholder="e.g. Counter 1"
          className="mt-1 w-full rounded border border-line px-3 py-2"
        />
      </div>
      <div>
        <label className="block text-sm text-ink-secondary">BIR MIN (Machine Identification Number)</label>
        <input
          value={min}
          onChange={(e) => setMin(e.target.value)}
          maxLength={40}
          className="mt-1 w-full rounded border border-line px-3 py-2 font-mono"
        />
        <p className="mt-1 text-xs text-ink-muted">Issued by the BIR for this machine. It can only belong to one terminal.</p>
      </div>
      {!initial && (
        <div>
          <label className="block text-sm text-ink-secondary">Device ID (optional)</label>
          <input
            value={deviceId}
            onChange={(e) => setDeviceId(e.target.value)}
            maxLength={60}
            className="mt-1 w-full rounded border border-line px-3 py-2 font-mono"
          />
          <p className="mt-1 text-xs text-ink-muted">
            Leave blank: the tablet links itself to this terminal the first time a cashier signs in on it.
          </p>
        </div>
      )}
      <div className="flex justify-end gap-3 pt-2">
        <button type="button" onClick={onClose} className="px-4 py-2 rounded-md border border-line text-ink-secondary hover:bg-canvas">
          Cancel
        </button>
        <LoadingButton loading={submitting} loadingLabel="Saving...">
          {initial ? 'Save changes' : 'Register terminal'}
        </LoadingButton>
      </div>
    </form>
  );
};

export default TerminalForm;
