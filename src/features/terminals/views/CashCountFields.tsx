import { sanitizeDecimal, sanitizeInteger } from '../../../shared/utils/numeric';
import { formatMoney } from '../models/readingFormat';
import { COUNTED_BILLS, countedOf, quantityOf, type CashCountForm } from '../models/cashCount';
import { linkButton } from './readingParts';

const input = 'rounded border border-line px-3 py-1.5 tabular-nums';

/** Counts the drawer bill by bill and adds it up, or takes only the total. */
const CashCountFields: React.FC<{ form: CashCountForm; onChange: (form: CashCountForm) => void }> = ({ form, onChange }) => (
  <div className="max-w-sm space-y-2">
    {form.byBill ? (
      <>
        {COUNTED_BILLS.map((bill) => (
          <label key={bill} className="flex items-center gap-3 text-sm text-ink-primary">
            <span className="w-14 tabular-nums">₱{bill.toLocaleString('en-US')}</span>
            <span aria-hidden="true" className="text-ink-muted">×</span>
            <input
              value={form.quantities[bill] ?? ''}
              onChange={(e) => onChange({ ...form, quantities: { ...form.quantities, [bill]: sanitizeInteger(e.target.value).slice(0, 5) } })}
              inputMode="numeric"
              placeholder="0"
              aria-label={`Number of ${bill} peso bills`}
              className={`${input} w-24`}
            />
            <span className="flex-1 text-right tabular-nums text-ink-secondary">{formatMoney(quantityOf(form, bill) * bill)}</span>
          </label>
        ))}
        <label className="flex items-center gap-3 text-sm text-ink-primary">
          <span className="w-14">Coins</span>
          <span aria-hidden="true" className="invisible">×</span>
          <input
            value={form.coins}
            onChange={(e) => onChange({ ...form, coins: sanitizeDecimal(e.target.value) })}
            inputMode="decimal"
            placeholder="0.00"
            aria-label="Total coins"
            className={`${input} w-24`}
          />
        </label>
        <p className="flex justify-between border-t border-line pt-2 text-sm font-semibold text-ink-primary">
          <span>Total</span>
          <span className="tabular-nums">{countedOf(form) ? formatMoney(countedOf(form)?.countedCash) : 'Not counted'}</span>
        </p>
      </>
    ) : (
      <input
        value={form.total}
        onChange={(e) => onChange({ ...form, total: sanitizeDecimal(e.target.value) })}
        inputMode="decimal"
        placeholder="0.00"
        aria-label="Counted cash"
        className={`${input} w-48`}
      />
    )}
    <button type="button" className={linkButton} onClick={() => onChange({ ...form, byBill: !form.byBill })}>
      {form.byBill ? 'Type the total instead' : 'Count by bill'}
    </button>
  </div>
);

export default CashCountFields;
