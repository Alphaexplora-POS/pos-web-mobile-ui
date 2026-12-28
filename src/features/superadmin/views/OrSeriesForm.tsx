import { useState } from 'react';
import { toast } from 'sonner';
import LoadingButton from '../../../shared/components/LoadingButton';
import { sanitizeInteger } from '../../../shared/utils/numeric';
import type { OrSeriesInput } from '../models/terminalAdminApi';
import { MAX_INVOICE_NUMBER, previewOrRange } from '../models/orNumber';
import { ReasonField, reasonIsMissing } from './parts';

/** The range in use now, of a branch or of one terminal. */
interface CurrentSeries {
  series: string;
  nextNumber: number | null;
  rangeEnd: number | null;
  remaining: number | null;
}

interface OrSeriesFormProps {
  current: CurrentSeries | null;
  /** What it means when there is none yet, or what this series is for. */
  hint: string;
  onSubmit: (input: OrSeriesInput) => Promise<boolean>;
  onClose: () => void;
}

const toInt = (v: string): number | null => (v.trim() === '' ? null : Number(v));

/** Callflow 1.2: register the first invoice series, or renew it when the range runs out. */
const OrSeriesForm: React.FC<OrSeriesFormProps> = ({ current, hint, onSubmit, onClose }) => {
  const [series, setSeries] = useState('');
  const [start, setStart] = useState('');
  const [end, setEnd] = useState('');
  const [next, setNext] = useState('');
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const preview = previewOrRange(series, toInt(start), toInt(end), toInt(next));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const rangeStart = toInt(start);
    const rangeEnd = toInt(end);
    const nextNumber = toInt(next);
    if (!/^[A-Za-z0-9-]{1,20}$/.test(series.trim())) return void toast.error('Series may use letters, numbers and dashes (max 20)');
    if (!rangeStart || !rangeEnd || rangeStart < 1 || rangeEnd < 1) return void toast.error('Enter the first and last number of the authorized range');
    if (rangeEnd > MAX_INVOICE_NUMBER) return void toast.error('Numbers may have at most 8 digits');
    if (rangeEnd < rangeStart) return void toast.error('The last number must be at or after the first number');
    if (nextNumber !== null && (nextNumber < rangeStart || nextNumber > rangeEnd)) {
      return void toast.error('"Start at" must sit inside the range');
    }
    setSubmitting(true);
    try {
      const ok = await onSubmit({
        series: series.trim(),
        rangeStart,
        rangeEnd,
        ...(nextNumber !== null ? { nextNumber } : {}),
        reason: reason.trim(),
      });
      if (ok) onClose();
    } finally {
      setSubmitting(false);
    }
  };

  const numberInput = (value: string, set: (v: string) => void, placeholder?: string) => (
    <input
      value={value}
      onChange={(e) => set(sanitizeInteger(e.target.value).slice(0, 8))}
      inputMode="numeric"
      placeholder={placeholder}
      className="mt-1 w-full rounded border border-line px-3 py-2 font-mono"
    />
  );

  return (
    <form className="space-y-4" onSubmit={submit}>
      {current ? (
        <div className="rounded-md bg-canvas px-3 py-2 text-sm text-ink-secondary">
          Current series <span className="font-mono font-semibold">{current.series}</span>: next number{' '}
          <span className="font-mono">{current.nextNumber}</span> of {current.rangeEnd}
          {current.remaining !== null && <> ({current.remaining.toLocaleString()} left)</>}. Saving replaces it. {hint}
        </div>
      ) : (
        <div className="rounded-md bg-canvas px-3 py-2 text-sm text-ink-secondary">
          {hint}
        </div>
      )}
      <div>
        <label className="block text-sm text-ink-secondary">Series (as printed on the BIR authority)</label>
        <input
          value={series}
          onChange={(e) => setSeries(e.target.value)}
          maxLength={20}
          placeholder="e.g. INV-A"
          className="mt-1 w-full rounded border border-line px-3 py-2 font-mono"
        />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-sm text-ink-secondary">First number</label>
          {numberInput(start, setStart, 'e.g. 1')}
        </div>
        <div>
          <label className="block text-sm text-ink-secondary">Last number</label>
          {numberInput(end, setEnd, 'e.g. 5000')}
        </div>
      </div>
      <div>
        <label className="block text-sm text-ink-secondary">Start at (optional)</label>
        {numberInput(next, setNext, 'Defaults to the first number')}
        <p className="mt-1 text-xs text-ink-muted">
          Only if some numbers in this range were already used (for example, invoices issued before the store started using this app). Otherwise leave it blank.
        </p>
      </div>
      <div className="rounded-md border border-line px-3 py-2 text-sm" aria-live="polite">
        <div className="text-xs font-semibold uppercase tracking-wide text-ink-muted">Invoice preview</div>
        {preview ? (
          <dl className="mt-1 space-y-0.5 text-ink-secondary">
            <div className="flex justify-between gap-3">
              <dt>Next invoice</dt>
              <dd className="font-mono font-semibold text-ink-primary">No. {preview.next}</dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt>Last in range</dt>
              <dd className="font-mono">{preview.last}</dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt>Numbers available</dt>
              <dd>{preview.count.toLocaleString()}</dd>
            </div>
          </dl>
        ) : (
          <p className="mt-1 text-ink-muted">
            Fill in the series and range to see how numbers will print. Example: series INV-A, first 1, last 5000 prints INV-A00000001.
          </p>
        )}
      </div>
      <ReasonField value={reason} onChange={setReason} />
      <div className="flex justify-end gap-3 pt-2">
        <button type="button" onClick={onClose} className="px-4 py-2 rounded-md border border-line text-ink-secondary hover:bg-canvas">
          Cancel
        </button>
        <LoadingButton loading={submitting} loadingLabel="Saving..." disabled={reasonIsMissing(reason)}>
          Save invoice series
        </LoadingButton>
      </div>
    </form>
  );
};

export default OrSeriesForm;
