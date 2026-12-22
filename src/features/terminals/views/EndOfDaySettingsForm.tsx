import { useState } from 'react';
import { toast } from 'sonner';
import LoadingButton from '../../../shared/components/LoadingButton';
import { sanitizeDecimal } from '../../../shared/utils/numeric';
import { formatBusinessDate, formatCutoff } from '../models/readingFormat';
import type { EndOfDayPatch, EndOfDaySettings } from '../models/readingTypes';

interface EndOfDaySettingsFormProps {
  settings: EndOfDaySettings;
  onSubmit: (patch: EndOfDayPatch) => Promise<boolean>;
  onClose: () => void;
}

/** When a branch's business day turns over, and how far off a cash count may be without a note. */
const EndOfDaySettingsForm: React.FC<EndOfDaySettingsFormProps> = ({ settings, onSubmit, onClose }) => {
  const savedCutoff = settings.nextDayCutoff ?? settings.dayCutoff;
  const [cutoff, setCutoff] = useState(savedCutoff);
  const [limit, setLimit] = useState(String(settings.cashVarianceLimit));
  const [submitting, setSubmitting] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cutoff || cutoff > '11:59') return void toast.error('Choose a cut-off between 12:00 AM and 11:59 AM');
    if (limit === '' || !/^\d+(\.\d{1,2})?$/.test(limit)) return void toast.error('Enter the cash difference in pesos, like 100 or 100.50');
    const patch: EndOfDayPatch = {
      ...(cutoff !== savedCutoff ? { dayCutoff: cutoff } : {}),
      ...(Number(limit) !== settings.cashVarianceLimit ? { cashVarianceLimit: Number(limit) } : {}),
    };
    if (Object.keys(patch).length === 0) return onClose();
    setSubmitting(true);
    try {
      if (await onSubmit(patch)) onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form className="space-y-4" onSubmit={submit}>
      <div>
        <label htmlFor="day-cutoff" className="block text-sm text-ink-secondary">
          Business day starts at
        </label>
        <input
          id="day-cutoff"
          type="time"
          max="11:59"
          value={cutoff}
          onChange={(e) => setCutoff(e.target.value)}
          className="mt-1 w-full rounded border border-line px-3 py-2"
        />
        <p className="mt-1 text-xs text-ink-muted">
          Sales before this time still belong to the day before. Between 12:00 AM and 11:59 AM. A change starts with the next business
          day.
          {settings.nextDayCutoff &&
            ` Until ${formatBusinessDate(settings.nextDayCutoffFrom)} the branch still uses ${formatCutoff(settings.dayCutoff)}.`}
        </p>
      </div>
      <div>
        <label htmlFor="cash-limit" className="block text-sm text-ink-secondary">
          Cash difference that needs a note (₱)
        </label>
        <input
          id="cash-limit"
          value={limit}
          onChange={(e) => setLimit(sanitizeDecimal(e.target.value))}
          inputMode="decimal"
          className="mt-1 w-full rounded border border-line px-3 py-2"
        />
        <p className="mt-1 text-xs text-ink-muted">
          A cashier who is over or short by this much or more must recount or explain it. 0 means any difference. Starts right away.
        </p>
      </div>
      <div className="flex justify-end gap-3 pt-2">
        <button type="button" onClick={onClose} className="px-4 py-2 rounded-md border border-line text-ink-secondary hover:bg-canvas">
          Cancel
        </button>
        <LoadingButton loading={submitting} loadingLabel="Saving...">
          Save settings
        </LoadingButton>
      </div>
    </form>
  );
};

export default EndOfDaySettingsForm;
