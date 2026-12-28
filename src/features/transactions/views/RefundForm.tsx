import LoadingButton from '../../../shared/components/LoadingButton';
import Select from '../../../shared/components/Select';
import { formatAmount } from '../../../shared/utils/formatCurrency';
import type { RefundDraft, Transaction } from '../models/transactionTypes';
import { useRole } from '../../../shared/hooks/useRole';
import { useRefundForm } from '../viewModels/useRefundForm';
import { refundStatus } from './refundStatus';

const stepButton =
  'h-9 w-9 rounded-md border border-line text-lg leading-none text-ink-primary hover:bg-canvas disabled:opacity-40';

const KINDS = [
  { value: 'refund', label: 'Refund', hint: 'The customer gets the money back.' },
  { value: 'return_only', label: 'Return only', hint: 'The items come back and no money is given.' },
] as const;

const RefundForm: React.FC<{
  sale: Transaction;
  reasonCodes: { id: string; name: string }[];
  onSubmit: (draft: RefundDraft) => Promise<void>;
}> = ({ sale, reasonCodes, onSubmit }) => {
  // returned medicine is not sold again unless someone chooses to
  const { isPharmacy } = useRole();
  const form = useRefundForm(sale, onSubmit, !isPharmacy);
  const isReturn = form.kind === 'return_only';

  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        void form.submit();
      }}
      className="mt-4 space-y-3 border-t border-line pt-4"
    >
      <div className="flex items-center justify-between gap-3">
        <h4 className="font-semibold text-ink-primary">Refund or return items</h4>
        {!form.loading && !form.loadError && !form.nothingLeft && (
          <button type="button" onClick={form.refundAll} className="text-sm font-medium text-brand hover:underline">
            Choose everything
          </button>
        )}
      </div>

      {form.refunds.map((r) => (
        <p key={r.id} className="text-sm text-ink-secondary">
          <span className={`mr-2 rounded px-2 py-0.5 text-xs font-medium ${refundStatus(r).chip}`}>
            {refundStatus(r).label}
          </span>
          {r.returnNumber && `${r.returnNumber} · `}{r.kind === 'return_only' ? 'No money' : formatAmount(r.amount)} · {r.items.map((i) => `${i.quantity} × ${i.productName}`).join(', ')}
        </p>
      ))}

      {form.loading ? (
        <p className="text-sm text-ink-muted">Checking earlier refunds…</p>
      ) : form.loadError ? (
        <p role="alert" className="text-sm text-error">{form.loadError}</p>
      ) : form.nothingLeft ? (
        <p className="text-sm text-ink-muted">Everything on this sale is already returned or waiting.</p>
      ) : (
        <>
          <fieldset className="grid gap-2 sm:grid-cols-2">
            <legend className="sr-only">What to do</legend>
            {KINDS.map((k) => (
              <label key={k.value} className={`flex cursor-pointer items-start gap-2 rounded-md border px-3 py-2.5 text-sm ${form.kind === k.value ? 'border-brand bg-brand-light' : 'border-line hover:bg-canvas'}`}>
                <input type="radio" name="refund-kind" className="mt-0.5" checked={form.kind === k.value} onChange={() => form.setKind(k.value)} />
                <span>
                  <span className="block font-medium text-ink-primary">{k.label}</span>
                  <span className="block text-xs text-ink-muted">{k.hint}</span>
                </span>
              </label>
            ))}
          </fieldset>
          <p className="text-xs text-ink-muted">An exchange for other items is done on the tablet.</p>

          <ul className="divide-y divide-line rounded-md border border-line">
            {form.lines.map((l) => (
              <li key={l.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-3 py-2.5">
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-ink-primary">
                    {l.item.productName} <span className="font-normal text-ink-muted">{l.item.variantSku}</span>
                  </p>
                  <p className="text-xs text-ink-muted">{l.left} of {l.item.quantity} can be returned</p>
                  {l.quantity > 0 && (
                    <label className="mt-1 inline-flex items-center gap-2 text-sm text-ink-secondary">
                      <input type="checkbox" checked={l.restock} onChange={(e) => form.setRestock(l.id, e.target.checked)} />
                      {isPharmacy ? 'Put back in stock (only if it can be sold again)' : 'Put back in stock (untick if damaged)'}
                    </label>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <button type="button" className={stepButton} disabled={l.quantity === 0} aria-label={`One less ${l.item.productName}`}
                    onClick={() => form.setQuantity(l.id, l.quantity - 1)}>−</button>
                  <span className="w-6 text-center text-sm font-semibold tabular-nums" aria-label={`${l.item.productName} to return`}>{l.quantity}</span>
                  <button type="button" className={stepButton} disabled={l.quantity >= l.left} aria-label={`One more ${l.item.productName}`}
                    onClick={() => form.setQuantity(l.id, l.quantity + 1)}>+</button>
                </div>
                {!isReturn && <span className="w-24 text-right text-sm tabular-nums text-ink-primary">{formatAmount(l.amount)}</span>}
              </li>
            ))}
          </ul>

          <div className="flex flex-wrap gap-3">
            <div className="min-w-48 flex-1">
              <span className="block text-sm text-ink-secondary">Reason</span>
              <Select
                value={form.reasonId}
                onChange={form.setReasonId}
                options={reasonCodes.map((r) => ({ value: r.id, label: r.name }))}
                placeholder="Select reason"
                title="Reason"
                className="mt-1 w-full"
                overlay
              />
            </div>
            <label className="min-w-48 flex-1 text-sm text-ink-secondary">
              Notes (optional)
              <input value={form.notes} maxLength={1000} onChange={(e) => form.setNotes(e.target.value)}
                className="mt-1 w-full rounded-md border border-line px-3 py-2 text-ink-primary" />
            </label>
          </div>

          {form.error && <p role="alert" className="text-sm text-error">{form.error}</p>}
          <LoadingButton loading={form.submitting} loadingLabel="Saving…" disabled={!form.anyChosen || !form.reasonId}>
            {isReturn ? 'Complete return' : form.total > 0 ? `Approve refund of ${formatAmount(form.total)}` : 'Approve refund'}
          </LoadingButton>
          <p className="text-xs text-ink-muted">
            {isReturn ? 'This completes the return. The sale and its total stay as they are.' : 'This approves the refund. The customer is paid in the next step.'}
          </p>
        </>
      )}
    </form>
  );
};

export default RefundForm;
