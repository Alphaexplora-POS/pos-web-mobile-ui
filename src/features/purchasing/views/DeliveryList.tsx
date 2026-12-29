import { useState } from 'react';
import LoadingButton from '../../../shared/components/LoadingButton';
import { formatExpiry } from '../../../shared/utils/formatExpiry';
import { notifyError } from '../../../shared/utils/notify';
import { fetchDeliveryPaperUrl } from '../models/purchaseOrdersApi';
import type { DeliveryPapers, DeliveryReceipt, PurchaseOrderDetail } from '../models/purchaseOrderTypes';
import { useDeliveryPapers } from '../viewModels/useDeliveryPapers';
import DeliveryPapersFields from './DeliveryPapersFields';

type AddPapers = (orderId: string, receiptId: string, papers: DeliveryPapers) => Promise<void>;

const linkClass = 'text-sm font-medium text-brand hover:underline disabled:opacity-50';

const AddPapersForm: React.FC<{ orderId: string; receipt: DeliveryReceipt; onAdd: AddPapers; onClose: () => void }> = ({ orderId, receipt, onAdd, onClose }) => {
  const papers = useDeliveryPapers(orderId, receipt);
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);
  const nothingNew =
    !papers.file &&
    papers.drNumber.trim() === (receipt.drNumber ?? '') &&
    papers.invoiceNumber.trim() === (receipt.invoiceNumber ?? '');

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFailed(false);
    try {
      const collected = await papers.collect();
      if (!collected) return;
      await onAdd(orderId, receipt.id, collected);
      onClose();
    } catch {
      setFailed(true);
    } finally {
      setSaving(false);
    }
  };

  return (
    <form className="mt-3 space-y-3 rounded-md bg-canvas p-3" onSubmit={save}>
      <DeliveryPapersFields papers={papers} disabled={saving} withFile={!receipt.hasFile} />
      {papers.uploadFailed && <p role="alert" className="text-sm text-error">The file was not uploaded. Check your connection and save again.</p>}
      {failed && <p role="alert" className="text-sm text-error">The papers were not saved. Please try again.</p>}
      <div className="flex justify-end gap-2">
        <button type="button" className="rounded-md border border-line bg-white px-4 py-2 text-sm text-ink-secondary hover:bg-canvas" disabled={saving} onClick={onClose}>Cancel</button>
        <LoadingButton loading={saving} loadingLabel="Saving…" disabled={nothingNew} className="text-sm">Save papers</LoadingButton>
      </div>
    </form>
  );
};

/** The deliveries an order had so far, with their numbers and papers. */
const DeliveryList: React.FC<{ order: PurchaseOrderDetail; onAddPapers: AddPapers }> = ({ order, onAddPapers }) => {
  const [addingTo, setAddingTo] = useState<string | null>(null);
  const [opening, setOpening] = useState<string | null>(null);
  const itemById = new Map(order.items.map((i) => [i.id, i]));

  const view = async (receiptId: string) => {
    // opened on the click itself, or the browser blocks it as a pop-up
    const tab = window.open('', '_blank');
    setOpening(receiptId);
    try {
      const url = await fetchDeliveryPaperUrl(order.id, receiptId);
      if (!tab) throw new Error('Allow pop-ups for this site to see the file');
      tab.opener = null;
      tab.location.href = url;
    } catch (err) {
      tab?.close();
      notifyError(err, 'The file could not be opened');
    } finally {
      setOpening(null);
    }
  };

  if (order.receipts.length === 0) return null;
  return (
    <section aria-label="Deliveries" className="mt-6 border-t border-line pt-4">
      <h3 className="text-sm font-semibold text-ink-primary">Deliveries</h3>
      <ul className="mt-2 divide-y divide-line rounded-lg border border-line">
        {order.receipts.map((r) => (
          <li key={r.id} className="px-4 py-3">
            <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-1">
              <div className="min-w-0 text-sm">
                <p className="font-medium text-ink-primary">
                  {new Date(r.receivedAt).toLocaleString()} <span className="font-normal text-ink-muted">by {r.receivedByName}</span>
                </p>
                <p className="text-ink-secondary">DR no. {r.drNumber || '—'} · Invoice no. {r.invoiceNumber || '—'}</p>
                <p className="text-xs text-ink-muted">
                  {r.items.map((i) => {
                    const item = itemById.get(i.itemId);
                    const dates = i.batches?.map((b) => `${b.qty} expires ${formatExpiry(b.expiryDate)}${b.batchNumber ? `, batch ${b.batchNumber}` : ''}`);
                    return `${i.receivedQty}${item && item.packSize > 1 ? ` ${item.packName ?? 'pack'}` : ''} × ${item?.productSku ?? 'item'}${dates ? ` (${dates.join('; ')})` : ''}`;
                  }).join(', ')}
                </p>
              </div>
              <div className="flex shrink-0 gap-4">
                {r.hasFile && (
                  <button type="button" className={linkClass} title={r.fileName ?? undefined} disabled={opening !== null} onClick={() => void view(r.id)}>
                    {opening === r.id ? 'Opening…' : 'View file'}
                  </button>
                )}
                {addingTo !== r.id && (
                  <button type="button" className={linkClass} onClick={() => setAddingTo(r.id)}>
                    {r.hasFile && r.drNumber && r.invoiceNumber ? 'Correct numbers' : 'Add papers'}
                  </button>
                )}
              </div>
            </div>
            {addingTo === r.id && <AddPapersForm orderId={order.id} receipt={r} onAdd={onAddPapers} onClose={() => setAddingTo(null)} />}
          </li>
        ))}
      </ul>
    </section>
  );
};

export default DeliveryList;
