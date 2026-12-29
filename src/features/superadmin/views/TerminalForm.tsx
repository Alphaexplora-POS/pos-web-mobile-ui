import { useState } from 'react';
import { toast } from 'sonner';
import LoadingButton from '../../../shared/components/LoadingButton';
import type { Terminal } from '../../terminals/models/terminalTypes';
import type { TerminalInput } from '../models/terminalAdminApi';
import { ReasonField, reasonIsMissing } from './parts';

interface TerminalFormProps {
  /** Set when editing an existing terminal; its branch cannot change. */
  initial?: Terminal;
  /** Without it there is no MIN, permit or serial number to ask for. What was entered before stays saved. */
  birAccredited: boolean;
  onSubmit: (data: TerminalInput) => Promise<boolean>;
  onClose: () => void;
}

const MIN_RE = /^[A-Za-z0-9-]+$/;

/** Callflow 1.1: register a POS terminal, with the BIR-issued MIN when the business is accredited. */
const TerminalForm: React.FC<TerminalFormProps> = ({ initial, birAccredited, onSubmit, onClose }) => {
  const [name, setName] = useState(initial?.name ?? '');
  const [min, setMin] = useState(initial?.min ?? '');
  const [ptu, setPtu] = useState(initial?.ptuNumber ?? '');
  const [serial, setSerial] = useState(initial?.serialNumber ?? '');
  const [ptuIssuedOn, setPtuIssuedOn] = useState(initial?.ptuIssuedOn ?? '');
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedMin = min.trim();
    if (!name.trim()) return void toast.error('Please name the terminal');
    if (birAccredited) {
      if (!trimmedMin || !MIN_RE.test(trimmedMin)) return void toast.error('Enter the BIR MIN (letters, numbers and dashes only)');
      if (ptu.trim() && !MIN_RE.test(ptu.trim())) return void toast.error('The Permit to Use number may only use letters, numbers and dashes');
      if (ptuIssuedOn && !ptu.trim()) return void toast.error('Enter the Permit to Use number that goes with the issue date');
    }
    setSubmitting(true);
    try {
      const ok = await onSubmit({
        name: name.trim(),
        ...(birAccredited ? { min: trimmedMin, ptuNumber: ptu.trim(), ptuIssuedOn: ptuIssuedOn || null, serialNumber: serial.trim() } : {}),
        reason: reason.trim(),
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
      {birAccredited && (
        <>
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
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="terminal-ptu" className="block text-sm text-ink-secondary">Permit to Use no. (optional)</label>
              <input id="terminal-ptu" value={ptu} onChange={(e) => setPtu(e.target.value)} maxLength={40} className="mt-1 w-full rounded border border-line px-3 py-2 font-mono" />
            </div>
            <div>
              <label htmlFor="terminal-ptu-date" className="block text-sm text-ink-secondary">Permit issued on (optional)</label>
              <input id="terminal-ptu-date" type="date" value={ptuIssuedOn} onChange={(e) => setPtuIssuedOn(e.target.value)} className="mt-1 w-full rounded border border-line px-3 py-2" />
            </div>
          </div>
          <div>
            <label htmlFor="terminal-serial" className="block text-sm text-ink-secondary">Serial number (optional)</label>
            <input id="terminal-serial" value={serial} onChange={(e) => setSerial(e.target.value)} maxLength={60} className="mt-1 w-full rounded border border-line px-3 py-2 font-mono" />
          </div>
        </>
      )}
      <ReasonField value={reason} onChange={setReason} />
      <div className="flex justify-end gap-3 pt-2">
        <button type="button" onClick={onClose} className="px-4 py-2 rounded-md border border-line text-ink-secondary hover:bg-canvas">
          Cancel
        </button>
        <LoadingButton loading={submitting} loadingLabel="Saving..." disabled={reasonIsMissing(reason)}>
          {initial ? 'Save changes' : 'Register terminal'}
        </LoadingButton>
      </div>
    </form>
  );
};

export default TerminalForm;
