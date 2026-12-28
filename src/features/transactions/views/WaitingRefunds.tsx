import { useState } from 'react';
import LoadingButton from '../../../shared/components/LoadingButton';
import Modal from '../../../shared/components/Modal';
import Select from '../../../shared/components/Select';
import Spinner from '../../../shared/components/Spinner';
import { formatAmount } from '../../../shared/utils/formatCurrency';
import type { PaymentMethod } from '../../configuration/models/configTypes';
import { isCash } from '../models/refundMath';
import { paidWith } from '../models/payments';
import type { Refund } from '../models/transactionTypes';
import { refundStatus } from './refundStatus';

const messageOf = (err: unknown): string => (err instanceof Error ? err.message : 'Something went wrong');
const smallButton = 'inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium disabled:opacity-50';

type Pay = (refund: Refund, method: PaymentMethod, referenceNumber: string) => Promise<void>;

const PayoutModal: React.FC<{ refund: Refund; methods: PaymentMethod[]; onPay: Pay; onClose: () => void }> = ({ refund, methods, onPay, onClose }) => {
  const [methodId, setMethodId] = useState((methods.find((m) => refund.salePayments.some((p) => p.method === m.name)) ?? methods[0]).id);
  const [reference, setReference] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const method = methods.find((m) => m.id === methodId);
    if (!method || busy) return;
    setBusy(true);
    setError(null);
    try {
      await onPay(refund, method, reference.trim());
      onClose();
    } catch (err) {
      setError(messageOf(err));
      setBusy(false);
    }
  };

  return (
    <Modal title="Record payout" size="sm" onClose={onClose}>
      <form noValidate onSubmit={submit} className="space-y-4">
        <p className="text-sm text-ink-secondary">
          Send <span className="font-semibold text-ink-primary">{formatAmount(refund.amount)}</span> to the customer first, then record it here.
          {refund.salePayments.length > 1 && (
            <> The sale was paid with {refund.salePayments.map((p) => `${p.method} ${formatAmount(p.amount)}`).join(' and ')}.</>
          )}
        </p>
        <div>
          <span className="block text-sm text-ink-secondary">Paid with</span>
          <Select value={methodId} onChange={setMethodId} options={methods.map((m) => ({ value: m.id, label: m.name }))} className="mt-1 w-full" title="Payout method" overlay />
        </div>
        <label className="block text-sm text-ink-secondary">
          Reference no. (optional)
          <input value={reference} maxLength={100} onChange={(e) => setReference(e.target.value)}
            className="mt-1 w-full rounded-md border border-line px-3 py-2 text-ink-primary" />
        </label>
        {error && <p role="alert" className="text-sm text-error">{error}</p>}
        <LoadingButton loading={busy} loadingLabel="Saving…">{`Paid ${formatAmount(refund.amount)}`}</LoadingButton>
      </form>
    </Modal>
  );
};

const WaitingRefund: React.FC<{
  refund: Refund;
  branchName?: string;
  otherMethods: PaymentMethod[];
  onDecide: (refund: Refund, approve: boolean) => Promise<void>;
  onComplete: (refund: Refund) => Promise<void>;
  onPayout: () => void;
}> = ({ refund, branchName, otherMethods, onDecide, onComplete, onPayout }) => {
  const [busy, setBusy] = useState<'approve' | 'deny' | 'complete' | null>(null);
  const [error, setError] = useState<string | null>(null);
  const status = refundStatus(refund);
  const isReturn = refund.kind === 'return_only';

  const run = async (action: 'approve' | 'deny' | 'complete') => {
    setBusy(action);
    setError(null);
    try {
      await (action === 'complete' ? onComplete(refund) : onDecide(refund, action === 'approve'));
    } catch (err) {
      setError(messageOf(err));
    } finally {
      setBusy(null);
    }
  };

  return (
    <li className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3 py-4">
      <div className="min-w-0 flex-1 basis-72 space-y-1 text-sm text-ink-secondary">
        <p className="flex flex-wrap items-center gap-2">
          <span className="text-base font-semibold text-ink-primary">{isReturn ? 'Return only, no money' : formatAmount(refund.amount)}</span>
          <span className={`rounded px-2 py-0.5 text-xs font-medium ${status.chip}`}>{status.label}</span>
        </p>
        <p className="text-ink-primary">
          {refund.items.map((i) => `${i.quantity} × ${i.productName}${i.restock ? '' : ' (not back in stock)'}`).join(', ')}
        </p>
        <p>{[refund.reason, refund.notes].filter(Boolean).join(' · ')}</p>
        <p className="text-ink-muted">
          {[`Invoice ${refund.saleNumber || 'none'}`, refund.salePayments.length > 0 && `paid with ${paidWith(refund.salePayments)}`, branchName, `asked by ${refund.requestedBy || 'unknown'}`, new Date(refund.createdAt).toLocaleString()]
            .filter(Boolean).join(' · ')}
        </p>
      </div>
      <div className="space-y-2 text-sm">
        {refund.status === 'pending_approval' ? (
          <div className="flex gap-2">
            <button type="button" disabled={busy !== null} onClick={() => void run('approve')} className={`${smallButton} bg-brand text-white hover:bg-brand-dark`}>
              {busy === 'approve' && <Spinner />}Approve
            </button>
            <button type="button" disabled={busy !== null} onClick={() => void run('deny')} className={`${smallButton} bg-error/10 text-error`}>
              {busy === 'deny' && <Spinner />}Deny
            </button>
          </div>
        ) : isReturn ? (
          <>
            <p className="max-w-64 text-ink-secondary">Complete it when the items are back.</p>
            <button type="button" disabled={busy !== null} onClick={() => void run('complete')} className={`${smallButton} bg-brand text-white hover:bg-brand-dark`}>
              {busy === 'complete' && <Spinner />}Complete return
            </button>
          </>
        ) : (
          <>
            <p className="max-w-64 text-ink-secondary">Cash: the cashier pays it from History on the tablet.</p>
            {otherMethods.length > 0 && (
              <button type="button" onClick={onPayout} className={`${smallButton} border border-line text-ink-primary hover:bg-canvas`}>
                Paid another way
              </button>
            )}
          </>
        )}
        {error && <p role="alert" className="max-w-64 text-error">{error}</p>}
      </div>
    </li>
  );
};

/** Every refund that still needs someone, whatever its date. */
const WaitingRefunds: React.FC<{
  refunds: Refund[];
  loading: boolean;
  error: string | null;
  branchNames: Map<string, string>;
  paymentMethods: PaymentMethod[];
  onDecide: (refund: Refund, approve: boolean) => Promise<void>;
  onComplete: (refund: Refund) => Promise<void>;
  onPay: Pay;
}> = ({ refunds, loading, error, branchNames, paymentMethods, onDecide, onComplete, onPay }) => {
  const [paying, setPaying] = useState<Refund | null>(null);
  // Cash has to leave a cashier's drawer, or that drawer's count would come out wrong.
  const otherMethods = paymentMethods.filter((m) => m.isActive && !isCash(m));

  return (
    <section className="rounded-lg border border-line bg-white p-6" aria-label="Waiting refunds">
      <h2 className="text-lg font-semibold text-ink-primary">
        Waiting <span className="ml-1 text-sm font-normal text-ink-muted">{loading || error ? '' : `${refunds.length}, all dates`}</span>
      </h2>
      {error ? (
        <p role="alert" className="mt-2 text-sm text-error">{error}</p>
      ) : loading ? (
        <p className="mt-2 text-sm text-ink-muted">Loading…</p>
      ) : refunds.length === 0 ? (
        <p className="mt-2 text-sm text-ink-muted">No refunds or returns are waiting.</p>
      ) : (
        <ul className="divide-y divide-line">
          {refunds.map((r) => (
            <WaitingRefund key={r.id} refund={r} branchName={branchNames.size > 1 ? branchNames.get(r.branchId) : undefined}
              otherMethods={otherMethods} onDecide={onDecide} onComplete={onComplete} onPayout={() => setPaying(r)} />
          ))}
        </ul>
      )}
      {paying && <PayoutModal refund={paying} methods={otherMethods} onPay={onPay} onClose={() => setPaying(null)} />}
    </section>
  );
};

export default WaitingRefunds;
