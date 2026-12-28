import { useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import LoadingButton from '../../../shared/components/LoadingButton';
import Spinner from '../../../shared/components/Spinner';
import ErrorState from '../../../shared/components/ErrorState';
import { formatCurrency } from '../../../shared/utils/formatCurrency';
import { OPEN_STATUSES, type DeliveryPapers, type PurchaseOrderDetail as Detail, type ReceiveInput, type ReceiveLine } from '../models/purchaseOrderTypes';
import { useDeliveryPapers } from '../viewModels/useDeliveryPapers';
import DeliveryList from './DeliveryList';
import DeliveryPapersFields from './DeliveryPapersFields';
import StatusBadge from './StatusBadge';

interface PurchaseOrderDetailProps {
  order: Detail | undefined;
  loading: boolean;
  error: string | null;
  branchName: string;
  onReceive: (id: string, input: ReceiveInput) => Promise<unknown>;
  onAddPapers: (orderId: string, receiptId: string, papers: DeliveryPapers) => Promise<void>;
  onReload: () => void;
  onClose: () => void;
}

const PurchaseOrderDetail: React.FC<PurchaseOrderDetailProps> = ({ order, loading, error, branchName, onReceive, onAddPapers, onReload, onClose }) => {
  // What arrives today, per item. Defaults to everything still outstanding.
  const [arriving, setArriving] = useState<Record<string, string>>({});
  const [batches, setBatches] = useState<Record<string, { batchNumber?: string; expiryDate?: string }>>({});
  const [submitting, setSubmitting] = useState(false);
  const [notConfirmed, setNotConfirmed] = useState(false);
  const papers = useDeliveryPapers(order?.id ?? '');
  // One id per delivery: a double click, or trying again after a lost answer, cannot add the stock twice.
  const receiptId = useRef(crypto.randomUUID());
  const sending = useRef(false);

  const startNextDelivery = () => {
    receiptId.current = crypto.randomUUID();
    setNotConfirmed(false);
    papers.clear();
  };

  useEffect(() => {
    if (!order) return;
    // saved after all, although its answer never arrived
    if (order.receipts.some((r) => r.id === receiptId.current)) startNextDelivery();
    setArriving(Object.fromEntries(order.items.map((i) => [i.id, String(Math.max(0, i.expectedQty - i.receivedQty))])));
    setBatches({}); // the next delivery is another batch
  }, [order]);

  if (loading) return <div className="flex justify-center py-12"><Spinner /></div>;
  if (error || !order) return <ErrorState message={error ?? 'Purchase order not found'} />;

  const isOpen = OPEN_STATUSES.includes(order.status);

  const submit = async (skipFile = false) => {
    if (sending.current) return;
    const lines: ReceiveLine[] = order.items.map((i) => ({
      id: i.id,
      receivedQty: Number(arriving[i.id] || 0),
      ...(i.trackExpiry ? { batchNumber: batches[i.id]?.batchNumber?.trim() || undefined, expiryDate: batches[i.id]?.expiryDate || undefined } : {}),
    }));
    for (const [idx, line] of lines.entries()) {
      const item = order.items[idx];
      if (!Number.isInteger(line.receivedQty) || line.receivedQty < 0) return void toast.error('Quantities must be whole numbers');
      if (line.receivedQty > item.expectedQty - item.receivedQty) {
        return void toast.error(`${item.productSku}: only ${item.expectedQty - item.receivedQty} still expected`);
      }
      if (item.trackExpiry && line.receivedQty > 0 && !line.expiryDate) return void toast.error(`Enter the expiry date of ${item.productSku}`);
    }
    if (lines.every((l) => l.receivedQty === 0)) return void toast.error('Enter how much arrived for at least one item');
    if (papers.fileError) return void toast.error(papers.fileError);
    sending.current = true;
    setSubmitting(true);
    setNotConfirmed(false);
    try {
      const collected = await papers.collect(skipFile);
      if (!collected) return;
      await onReceive(order.id, { receiptId: receiptId.current, items: lines, ...collected });
      startNextDelivery();
    } catch {
      setNotConfirmed(true);
      onReload(); // it may have been saved after all
    } finally {
      sending.current = false;
      setSubmitting(false);
    }
  };

  return (
    <>
    <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); void submit(); }}>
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
              <th className="py-2.5 pl-3 text-right font-semibold text-ink-muted">Ordered</th>
              <th className="py-2.5 pl-3 text-right font-semibold text-ink-muted">Received</th>
              <th className="py-2.5 pl-3 text-right font-semibold text-ink-muted">Unit cost</th>
              <th className={`py-2.5 pl-3 text-right font-semibold text-ink-muted ${isOpen ? '' : 'pr-4'}`}>Line total</th>
              {isOpen && <th className="py-2.5 pl-3 pr-4 text-right font-semibold text-ink-muted">Arrived now</th>}
            </tr>
          </thead>
          <tbody>
            {order.items.map((i) => {
              const remaining = i.expectedQty - i.receivedQty;
              return (
                <tr key={i.id} className="border-b border-line last:border-0">
                  <td className="py-2.5 pl-4 font-medium text-ink-primary">
                    {i.productSku}
                    {i.packSize > 1 && <span className="block text-xs font-normal text-ink-muted">by {i.packName ?? 'pack'} of {i.packSize}</span>}
                  </td>
                  <td className="py-2.5 pl-3 text-right">{i.expectedQty}</td>
                  <td className="py-2.5 pl-3 text-right">{i.receivedQty}</td>
                  <td className="py-2.5 pl-3 text-right">{formatCurrency(i.unitCost)}</td>
                  <td className={`py-2.5 pl-3 text-right ${isOpen ? '' : 'pr-4'}`}>{formatCurrency(i.expectedQty * i.unitCost)}</td>
                  {isOpen && (
                    <td className="py-2 pl-3 pr-4 text-right">
                      {remaining > 0 ? (
                        <>
                        <input
                          className="w-20 rounded-md border border-line px-2 py-1 text-right text-sm"
                          inputMode="numeric"
                          aria-label={`Quantity received for ${i.productSku}`}
                          value={arriving[i.id] ?? ''}
                          onChange={(e) => setArriving((a) => ({ ...a, [i.id]: e.target.value.replace(/\D/g, '') }))}
                        />
                        {i.trackExpiry && Number(arriving[i.id]) > 0 && (
                          <div className="mt-2 flex flex-col items-end gap-1.5">
                            <input
                              type="date"
                              aria-label={`Expiry date of ${i.productSku}`}
                              title="Expiry date"
                              className="w-36 rounded-md border border-line px-2 py-1 text-sm"
                              value={batches[i.id]?.expiryDate ?? ''}
                              onChange={(e) => setBatches((b) => ({ ...b, [i.id]: { ...b[i.id], expiryDate: e.target.value } }))}
                            />
                            <input
                              aria-label={`Batch number of ${i.productSku}`}
                              placeholder="Batch no. (optional)"
                              maxLength={60}
                              className="w-36 rounded-md border border-line px-2 py-1 text-sm"
                              value={batches[i.id]?.batchNumber ?? ''}
                              onChange={(e) => setBatches((b) => ({ ...b, [i.id]: { ...b[i.id], batchNumber: e.target.value } }))}
                            />
                          </div>
                        )}
                        </>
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

      {isOpen && (
        <fieldset className="rounded-lg border border-line p-4">
          <legend className="px-1 text-sm font-semibold text-ink-primary">Delivery papers (optional)</legend>
          <DeliveryPapersFields papers={papers} disabled={submitting} />
          {papers.uploadFailed && (
            <div role="alert" className="mt-3 rounded-md border border-error/30 bg-error/5 p-3 text-sm">
              <p className="text-error">The file was not uploaded, so the delivery is not confirmed yet.</p>
              <div className="mt-2 flex flex-wrap gap-2">
                <button type="button" className="rounded-md bg-brand px-3 py-1.5 font-medium text-white hover:bg-brand-dark disabled:opacity-50" disabled={submitting} onClick={() => void submit()}>
                  Try again
                </button>
                <button type="button" className="rounded-md border border-line bg-white px-3 py-1.5 font-medium text-ink-secondary hover:bg-canvas disabled:opacity-50" disabled={submitting} onClick={() => void submit(true)}>
                  Confirm without the file
                </button>
              </div>
              <p className="mt-2 text-xs text-ink-muted">You can add the file to the delivery later.</p>
            </div>
          )}
        </fieldset>
      )}
      {notConfirmed && (
        <p role="alert" className="rounded-md border border-error/30 bg-error/5 px-3 py-2 text-sm text-error">
          The delivery was not confirmed. Check the message or your connection, then confirm again. The stock is added only once.
        </p>
      )}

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
          {order.items.some((i) => i.trackExpiry) && ' Two expiry dates in one delivery? Confirm the first part, then the rest.'}
        </p>
      )}
    </form>
    <DeliveryList order={order} onAddPapers={onAddPapers} />
    </>
  );
};

export default PurchaseOrderDetail;
