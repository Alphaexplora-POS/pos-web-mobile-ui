import { useState } from 'react';
import { toast } from 'sonner';
import LoadingButton from '../../../shared/components/LoadingButton';
import type { InvoiceDetails } from '../../terminals/models/terminalTypes';
import type { InvoiceDetailsInput } from '../models/terminalAdminApi';
import { ReasonField, reasonIsMissing } from './parts';

interface InvoiceDetailsFormProps {
  details: InvoiceDetails;
  birAccredited: boolean;
  onSubmit: (input: InvoiceDetailsInput) => Promise<boolean>;
  onClose: () => void;
}

const TIN_RE = /^\d{3}-?\d{3}-?\d{3}-?\d{3,5}$/;
const INPUT = 'mt-1 w-full rounded border border-line px-3 py-2';

/** The registered business details printed on every invoice of a branch. Without BIR accreditation only the name and address. */
const InvoiceDetailsForm: React.FC<InvoiceDetailsFormProps> = ({ details, birAccredited, onSubmit, onClose }) => {
  const [registeredName, setRegisteredName] = useState(details.registeredName ?? '');
  const [tin, setTin] = useState(details.tin ?? '');
  const [registeredAddress, setRegisteredAddress] = useState(details.registeredAddress ?? '');
  const [footer, setFooter] = useState(details.footer ?? '');
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (birAccredited && tin.trim() && !TIN_RE.test(tin.trim())) return void toast.error('Enter the TIN with its branch code, like 123-456-789-00000');
    setSubmitting(true);
    try {
      const saved = await onSubmit({
        registeredName: registeredName.trim(),
        registeredAddress: registeredAddress.trim(),
        ...(birAccredited ? { tin: tin.trim(), footer: footer.trim() } : {}),
        reason: reason.trim(),
      });
      if (saved) onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form className="space-y-4" onSubmit={submit}>
      <p className="text-sm text-ink-secondary">
        {birAccredited ? "Copy these from the branch's BIR Certificate of Registration." : 'Printed at the top of every slip.'} Anything left blank is not printed.
      </p>
      <div>
        <label htmlFor="inv-name" className="block text-sm text-ink-secondary">Registered name</label>
        <input id="inv-name" value={registeredName} onChange={(e) => setRegisteredName(e.target.value)} maxLength={160} className={INPUT} />
      </div>
      {birAccredited && (
        <div>
          <label htmlFor="inv-tin" className="block text-sm text-ink-secondary">TIN with branch code</label>
          <input id="inv-tin" value={tin} onChange={(e) => setTin(e.target.value)} maxLength={20} placeholder="123-456-789-00000" className={`${INPUT} font-mono`} />
        </div>
      )}
      <div>
        <label htmlFor="inv-address" className="block text-sm text-ink-secondary">Registered address</label>
        <textarea id="inv-address" value={registeredAddress} onChange={(e) => setRegisteredAddress(e.target.value)} maxLength={255} rows={2} className={INPUT} />
      </div>
      {birAccredited && (
        <div>
          <label htmlFor="inv-footer" className="block text-sm text-ink-secondary">Lines at the bottom (optional)</label>
          <textarea id="inv-footer" value={footer} onChange={(e) => setFooter(e.target.value)} maxLength={500} rows={3} className={INPUT} />
          <p className="mt-1 text-xs text-ink-muted">For example the POS supplier's name, TIN and accreditation number, if the BIR asks for them.</p>
        </div>
      )}
      <ReasonField value={reason} onChange={setReason} />
      <div className="flex justify-end gap-3 pt-2">
        <button type="button" onClick={onClose} className="px-4 py-2 rounded-md border border-line text-ink-secondary hover:bg-canvas">
          Cancel
        </button>
        <LoadingButton loading={submitting} loadingLabel="Saving..." disabled={reasonIsMissing(reason)}>
          Save invoice details
        </LoadingButton>
      </div>
    </form>
  );
};

export default InvoiceDetailsForm;
