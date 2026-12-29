import { Fragment, useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import LoadingButton from '../../../shared/components/LoadingButton';
import Spinner from '../../../shared/components/Spinner';
import ErrorState from '../../../shared/components/ErrorState';
import { useRole } from '../../../shared/hooks/useRole';
import { formatCurrency } from '../../../shared/utils/formatCurrency';
import { OPEN_STATUSES, type DeliveryPapers, type PurchaseOrderDetail as Detail, type ReceiveInput } from '../models/purchaseOrderTypes';
import { remainingOf, useDeliveryLines } from '../viewModels/useDeliveryLines';
import { useDeliveryPapers } from '../viewModels/useDeliveryPapers';
import DeliveryList from './DeliveryList';
import DeliveryPapersFields from './DeliveryPapersFields';
import ExpiryParts from './ExpiryParts';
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
  const { isPharmacy } = useRole();
  const arriving = useDeliveryLines(order);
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
  }, [order]);

  if (loading) return <div className="flex justify-center py-12"><Spinner /></div>;
  if (error || !order) return <ErrorState message={error ?? 'Purchase order not found'} />;

  const isOpen = OPEN_STATUSES.includes(order.status);

  const submit = async (skipFile = false) => {
    if (sending.current) return;
    const delivery = arriving.collect();
    if ('problem' in delivery) return void toast.error(delivery.problem);
    if (papers.fileError) return void toast.error(papers.fileError);
    sending.current = true;
    setSubmitting(true);
    setNotConfirmed(false);
    try {
      const collected = await papers.collect(skipFile);
      if (!collected) return;
      await onReceive(order.id, { receiptId: receiptId.current, items: delivery.lines, ...collected });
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
              const remaining = remainingOf(i);
              const dated = isOpen && i.trackExpiry && remaining > 0;
              const [part] = arriving.partsOf(i.id);
              return (
                <Fragment key={i.id}>
                <tr className={dated ? '' : 'border-b border-line last:border-0'}>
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
                      {remaining === 0 ? (
                        <span className="text-ink-muted">Complete</span>
                      ) : dated ? (
                        <span className="font-semibold text-ink-primary">{arriving.arrivingOf(i.id)}</span>
                      ) : (
                        <input
                          className="w-20 rounded-md border border-line px-2 py-1 text-right text-sm"
                          inputMode="numeric"
                          aria-label={`Quantity received for ${i.productSku}`}
                          value={part?.qty ?? ''}
                          onChange={(e) => part && arriving.patch(i.id, part.key, { qty: e.target.value.replace(/\D/g, '') })}
                        />
                      )}
                    </td>
                  )}
                </tr>
                {dated && (
                  <tr className="border-b border-line last:border-0">
                    <td colSpan={6} className="px-4 pb-3">
                      <ExpiryParts item={i} lines={arriving} disabled={submitting} />
                    </td>
                  </tr>
                )}
                </Fragment>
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
          {isPharmacy && order.items.some((i) => !i.trackExpiry && remainingOf(i) > 0) && ' No expiry date to fill in for an item? Edit the product and tick "Has an expiry date".'}
        </p>
      )}
    </form>
    <DeliveryList order={order} onAddPapers={onAddPapers} />
    </>
  );
};

export default PurchaseOrderDetail;
