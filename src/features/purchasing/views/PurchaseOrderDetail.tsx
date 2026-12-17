import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import LoadingButton from '../../../shared/components/LoadingButton';
import Spinner from '../../../shared/components/Spinner';
import ErrorState from '../../../shared/components/ErrorState';
import { formatCurrency } from '../../../shared/utils/formatCurrency';
import { OPEN_STATUSES, type PurchaseOrderDetail as Detail, type ReceiveLine } from '../models/purchaseOrderTypes';
import StatusBadge from './StatusBadge';

interface PurchaseOrderDetailProps {
  order: Detail | undefined;
  loading: boolean;
  error: string | null;
  branchName: string;
  onReceive: (id: string, lines: ReceiveLine[]) => Promise<unknown>;
  onClose: () => void;
}

const PurchaseOrderDetail: React.FC<PurchaseOrderDetailProps> = ({ order, loading, error, branchName, onReceive, onClose }) => {
  // What arrives today, per item. Defaults to everything still outstanding.
  const [arriving, setArriving] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!order) return;
    setArriving(Object.fromEntries(order.items.map((i) => [i.id, String(Math.max(0, i.expectedQty - i.receivedQty))])));
  }, [order]);

  if (loading) return <div className="flex justify-center py-12"><Spinner /></div>;
  if (error || !order) return <ErrorState message={error ?? 'Purchase order not found'} />;

  const isOpen = OPEN_STATUSES.includes(order.status);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const lines = order.items.map((i) => ({ id: i.id, receivedQty: Number(arriving[i.id] || 0) }));
    for (const [idx, line] of lines.entries()) {
      const item = order.items[idx];
      if (!Number.isInteger(line.receivedQty) || line.receivedQty < 0) return void toast.error('Quantities must be whole numbers');
      if (line.receivedQty > item.expectedQty - item.receivedQty) {
        return void toast.error(`${item.productSku}: only ${item.expectedQty - item.receivedQty} still expected`);
      }
    }
    if (lines.every((l) => l.receivedQty === 0)) return void toast.error('Enter how much arrived for at least one item');
    setSubmitting(true);
    try {
      await onReceive(order.id, lines);
    } catch {
      /* the API client already showed the error toast */
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form className="space-y-4" onSubmit={submit}>
      <div className="grid grid-cols-2 gap-x-6 gap-y-2 text-sm md:grid-cols-4">
        <div><p className="text-ink-muted">Status</p><StatusBadge status={order.status} /></div>
        <div><p className="text-ink-muted">Branch</p><p className="font-medium text-ink-primary">{branchName || '—'}</p></div>
        <div><p className="text-ink-muted">Supplier</p><p className="font-medium text-ink-primary">{order.supplierName || '—'}</p></div>
        <div><p className="text-ink-muted">Expected</p><p className="font-medium text-ink-primary">{order.expectedDate ?? '—'}</p></div>
      </div>
      {order.notes && <p className="rounded-md bg-canvas px-3 py-2 text-sm text-ink-secondary">{order.notes}</p>}

      <div className="overflow-x-auto rounded-lg border border-line">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-line bg-canvas">
              <th className="py-2.5 pl-4 text-left font-semibold text-ink-muted">SKU</th>
              <th className="py-2.5 text-right font-semibold text-ink-muted">Ordered</th>
              <th className="py-2.5 text-right font-semibold text-ink-muted">Received</th>
              <th className="py-2.5 text-right font-semibold text-ink-muted">Unit cost</th>
              <th className={`py-2.5 text-right font-semibold text-ink-muted ${isOpen ? '' : 'pr-4'}`}>Line total</th>
              {isOpen && <th className="py-2.5 pr-4 text-right font-semibold text-ink-muted">Arrived now</th>}
            </tr>
          </thead>
          <tbody>
            {order.items.map((i) => {
              const remaining = i.expectedQty - i.receivedQty;
              return (
                <tr key={i.id} className="border-b border-line last:border-0">
                  <td className="py-2.5 pl-4 font-medium text-ink-primary">{i.productSku}</td>
                  <td className="py-2.5 text-right">{i.expectedQty}</td>
                  <td className="py-2.5 text-right">{i.receivedQty}</td>
                  <td className="py-2.5 text-right">{formatCurrency(i.unitCost)}</td>
                  <td className={`py-2.5 text-right ${isOpen ? '' : 'pr-4'}`}>{formatCurrency(i.expectedQty * i.unitCost)}</td>
                  {isOpen && (
                    <td className="py-2 pr-4 text-right">
                      {remaining > 0 ? (
                        <input
                          className="w-20 rounded-md border border-line px-2 py-1 text-right text-sm"
                          inputMode="numeric"
                          aria-label={`Quantity received for ${i.productSku}`}
                          value={arriving[i.id] ?? ''}
                          onChange={(e) => setArriving((a) => ({ ...a, [i.id]: e.target.value.replace(/\D/g, '') }))}
                        />
                      ) : (
                        <span className="text-ink-muted">Complete</span>
                      )}
                    </td>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="flex items-center justify-between">
        <p className="text-sm text-ink-secondary">
          Order total: <span className="font-semibold text-ink-primary">{formatCurrency(order.totalCost)}</span>
        </p>
        <div className="flex gap-2">
          <button type="button" className="rounded-md border border-line px-4 py-2 text-ink-secondary hover:bg-canvas disabled:opacity-50" onClick={onClose} disabled={submitting}>
            Close
          </button>
          {isOpen && <LoadingButton loading={submitting} loadingLabel="Confirming…">Confirm Delivery</LoadingButton>}
        </div>
      </div>
      {isOpen && (
        <p className="text-xs text-ink-muted">
          Confirming adds the arrived quantities to this branch's stock and updates each item's average cost. If something is still missing, the order stays open.
        </p>
      )}
    </form>
  );
};

export default PurchaseOrderDetail;
