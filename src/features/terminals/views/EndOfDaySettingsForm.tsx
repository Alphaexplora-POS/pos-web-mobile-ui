import { useState } from 'react';
import { toast } from 'sonner';
import LoadingButton from '../../../shared/components/LoadingButton';
import { sanitizeDecimal } from '../../../shared/utils/numeric';
import { formatBusinessDate, formatCutoff } from '../models/readingFormat';
import type { EndOfDayPatch, EndOfDaySettings } from '../models/readingTypes';

interface EndOfDaySettingsFormProps {
  settings: EndOfDaySettings;
  /** Only the owner decides what the tablet shows. */
  isOwner: boolean;
  onSubmit: (patch: EndOfDayPatch) => Promise<boolean>;
  onClose: () => void;
}

interface SwitchProps {
  label: string;
  hint: string;
  checked: boolean;
  disabled: boolean;
  onChange: (checked: boolean) => void;
}

const Switch: React.FC<SwitchProps> = ({ label, hint, checked, disabled, onChange }) => (
  <label className="flex items-start gap-3 text-sm">
    <input type="checkbox" className="mt-0.5 h-4 w-4 accent-brand" checked={checked} disabled={disabled} onChange={(e) => onChange(e.target.checked)} />
    <span>
      <span className="font-medium text-ink-primary">{label}</span>
      <span className="block text-xs text-ink-muted">{hint}</span>
    </span>
  </label>
);

/** When a branch's business day turns over, how far off a cash count may be without a note, and what the tablet shows. */
const EndOfDaySettingsForm: React.FC<EndOfDaySettingsFormProps> = ({ settings, isOwner, onSubmit, onClose }) => {
  const savedCutoff = settings.nextDayCutoff ?? settings.dayCutoff;
  const [cutoff, setCutoff] = useState(savedCutoff);
  const [limit, setLimit] = useState(String(settings.cashVarianceLimit));
  const [opensAt, setOpensAt] = useState(settings.opensAt ?? '');
  const [closesAt, setClosesAt] = useState(settings.closesAt ?? '');
  const [tabletInventory, setTabletInventory] = useState(settings.tabletInventory);
  const [hideTotals, setHideTotals] = useState(settings.hideCashierTotals);
  const [splitPayment, setSplitPayment] = useState(settings.splitPayment);
  const [submitting, setSubmitting] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cutoff || cutoff > '11:59') return void toast.error('Choose a cut-off between 12:00 AM and 11:59 AM');
    if (limit === '' || !/^\d+(\.\d{1,2})?$/.test(limit)) return void toast.error('Enter the cash difference in pesos, like 100 or 100.50');
    if ((opensAt === '') !== (closesAt === '')) return void toast.error('Enter both the opening and the closing time, or leave both empty');
    const hoursChanged = opensAt !== (settings.opensAt ?? '') || closesAt !== (settings.closesAt ?? '');
    const patch: EndOfDayPatch = {
      ...(cutoff !== savedCutoff ? { dayCutoff: cutoff } : {}),
      ...(Number(limit) !== settings.cashVarianceLimit ? { cashVarianceLimit: Number(limit) } : {}),
      ...(hoursChanged ? { opensAt: opensAt || null, closesAt: closesAt || null } : {}),
      ...(tabletInventory !== settings.tabletInventory ? { tabletInventory } : {}),
      ...(hideTotals !== settings.hideCashierTotals ? { hideCashierTotals: hideTotals } : {}),
      ...(splitPayment !== settings.splitPayment ? { splitPayment } : {}),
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
      <fieldset>
        <legend className="block text-sm text-ink-secondary">Opening hours (optional)</legend>
        <div className="mt-1 grid grid-cols-2 gap-3">
          <label className="text-xs text-ink-muted">
            Opens at
            <input type="time" value={opensAt} onChange={(e) => setOpensAt(e.target.value)} className="mt-1 w-full rounded border border-line px-3 py-2 text-base text-ink-primary" />
          </label>
          <label className="text-xs text-ink-muted">
            Closes at
            <input type="time" value={closesAt} onChange={(e) => setClosesAt(e.target.value)} className="mt-1 w-full rounded border border-line px-3 py-2 text-base text-ink-primary" />
          </label>
        </div>
        <p className="mt-1 text-xs text-ink-muted">
          Readings then show how early or late the day started and ended. Nothing is blocked. Closing may be after midnight.
          {(opensAt || closesAt) && (
            <>
              {' '}
              <button type="button" className="font-medium text-brand underline underline-offset-2" onClick={() => { setOpensAt(''); setClosesAt(''); }}>
                Clear the hours
              </button>
            </>
          )}
        </p>
      </fieldset>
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
      <fieldset className="space-y-3 border-t border-line pt-4">
        <legend className="sr-only">Tablet</legend>
        <Switch
          label="Inventory on the tablet"
          hint="Managers and supervisors can see the stock list and change stock on the tablet. When off, stock is changed only here."
          checked={tabletInventory}
          disabled={!isOwner}
          onChange={setTabletInventory}
        />
        <Switch
          label="Hide totals from cashiers"
          hint="Cashiers do not see sales totals, expected cash or over and short. They still see each sale. Managers and supervisors see everything."
          checked={hideTotals}
          disabled={!isOwner}
          onChange={setHideTotals}
        />
        <Switch
          label="Split payment"
          hint="Cashiers can take one sale with several methods, for example part cash and part GCash. When off, each sale is paid with one method."
          checked={splitPayment}
          disabled={!isOwner}
          onChange={setSplitPayment}
        />
        {!isOwner && <p className="text-xs text-ink-muted">Only the owner can change these.</p>}
      </fieldset>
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
