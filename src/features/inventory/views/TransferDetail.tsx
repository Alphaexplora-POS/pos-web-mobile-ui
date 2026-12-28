import { useState } from 'react';
import { toast } from 'sonner';
import ConfirmModal from '../../../shared/components/ConfirmModal';
import LoadingButton from '../../../shared/components/LoadingButton';
import { printHtml } from '../../../shared/utils/printHtml';
import { transferSheet } from '../models/transferSheet';
import { TRANSFER_STATUS, pieces, shortOf, type Transfer } from '../models/transferTypes';

interface TransferDetailProps {
  transfer: Transfer;
  store: string;
  onEdit: () => void;
  onSend: () => Promise<void>;
  onReceive: (items: { id: string; receivedQty: number }[], note?: string) => Promise<void>;
  onCancel: () => Promise<void>;
}

const button = 'rounded-md border border-line px-4 py-2 hover:bg-canvas disabled:opacity-50';
const secondary = `${button} text-ink-secondary`;

const TransferDetail: React.FC<TransferDetailProps> = ({ transfer: t, store, onEdit, onSend, onReceive, onCancel }) => {
  const [confirming, setConfirming] = useState<'send' | 'cancel' | null>(null);
  const [counting, setCounting] = useState(false);
  const [saving, setSaving] = useState(false);
  const [note, setNote] = useState('');
  // what arrived, per item; everything until someone types less
  const [arrived, setArrived] = useState<Record<string, string>>({});

  const receiving = counting && t.canReceive;
  const arrivedOf = (id: string, sent: number) => (arrived[id] === undefined ? sent : Number(arrived[id]));
  const missing = t.items.reduce((sum, i) => sum + Math.max(0, i.quantity - arrivedOf(i.id, i.quantity)), 0);
  const short = shortOf(t);
  const steps = [
    { label: 'Made', at: t.createdAt, by: t.createdByName },
    { label: 'Sent', at: t.sentAt, by: t.sentByName },
    { label: 'Received', at: t.receivedAt, by: t.receivedByName },
    { label: 'Cancelled', at: t.cancelledAt, by: t.cancelledByName },
  ].filter((s) => s.at);

  const receive = async () => {
    const items = t.items.map((i) => ({ id: i.id, receivedQty: arrivedOf(i.id, i.quantity) }));
    if (items.some((item, n) => item.receivedQty > t.items[n].quantity)) return void toast.error('You cannot receive more than was sent');
    if (missing > 0 && !note.trim()) return void toast.error('Write why less arrived');
    setSaving(true);
    try {
      await onReceive(items, note.trim() || undefined);
    } catch {
      /* already shown */
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-x-6 gap-y-3 text-sm md:grid-cols-4">
        <div>
          <p className="text-ink-muted">Status</p>
          <span className={`inline-block rounded px-3 py-1 font-medium ${TRANSFER_STATUS[t.status].chip}`}>{TRANSFER_STATUS[t.status].label}</span>
        </div>
        <div><p className="text-ink-muted">From</p><p className="font-medium text-ink-primary">{t.fromBranchName}</p></div>
        <div><p className="text-ink-muted">To</p><p className="font-medium text-ink-primary">{t.toBranchName}</p></div>
        <div><p className="text-ink-muted">Pieces</p><p className="font-medium text-ink-primary">{pieces(t.items)}</p></div>
      </div>
      <ul className="text-sm text-ink-secondary">
        {steps.map((s) => (
          <li key={s.label}><span className="inline-block w-20 text-ink-muted">{s.label}</span> {new Date(s.at as string).toLocaleString()}{s.by && ` by ${s.by}`}</li>
        ))}
      </ul>
      {t.notes && <p className="rounded-md bg-canvas px-3 py-2 text-sm text-ink-secondary">{t.notes}</p>}
      {short > 0 && (
        <p className="rounded-md bg-warning/10 px-3 py-2 text-sm text-warning">
          Short: {short} piece{short === 1 ? '' : 's'} did not arrive{t.receiveNote && `. ${t.receiveNote}`}
        </p>
      )}

      <div className="overflow-x-auto rounded-lg border border-line">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-line bg-canvas">
              <th className="py-2.5 pl-4 text-left font-semibold text-ink-muted">Item</th>
              <th className="px-3 py-2.5 text-right font-semibold text-ink-muted">{t.sentAt ? 'Sent' : 'To send'}</th>
              <th className="py-2.5 pr-4 text-right font-semibold text-ink-muted">{receiving ? 'Arrived' : 'Received'}</th>
            </tr>
          </thead>
          <tbody>
            {t.items.map((i) => (
              <tr key={i.id} className="border-b border-line last:border-0">
                <td className="py-2.5 pl-4">
                  <p className="font-medium text-ink-primary">{i.productName}{i.variantLabel && `, ${i.variantLabel}`}</p>
                  <p className="text-xs text-ink-muted">{i.productSku}</p>
                </td>
                <td className="px-3 py-2.5 text-right tabular-nums">{i.quantity}</td>
                <td className="py-2 pr-4 text-right tabular-nums">
                  {receiving ? (
                    <input
                      className="w-20 rounded-md border border-line px-2 py-1 text-right"
                      inputMode="numeric"
                      aria-label={`Arrived of ${i.productName}`}
                      value={arrived[i.id] ?? String(i.quantity)}
                      onChange={(e) => setArrived((prev) => ({ ...prev, [i.id]: e.target.value.replace(/\D/g, '').slice(0, 6) }))}
                    />
                  ) : (
                    <span className={i.receivedQty !== null && i.receivedQty < i.quantity ? 'font-medium text-warning' : ''}>{i.receivedQty ?? '—'}</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {receiving && (
        <label className="block text-sm text-ink-secondary">
          {missing > 0 ? `${missing} piece${missing === 1 ? '' : 's'} missing. What happened? (required)` : 'Note (optional)'}
          <input className="mt-1 w-full rounded-md border border-line px-3 py-2 text-sm" value={note} maxLength={500} onChange={(e) => setNote(e.target.value)} />
        </label>
      )}

      <div className="flex flex-wrap justify-end gap-2 border-t border-line pt-4">
        {receiving ? (
          <>
            <button type="button" className={secondary} disabled={saving} onClick={() => setCounting(false)}>Back</button>
            <LoadingButton type="button" loading={saving} loadingLabel="Saving…" onClick={() => void receive()}>Confirm receiving</LoadingButton>
          </>
        ) : (
          <>
            <button type="button" className={secondary} onClick={() => printHtml(transferSheet(store, t))}>Print</button>
            {t.canCancel && <button type="button" className={`${button} text-error`} onClick={() => setConfirming('cancel')}>Cancel transfer</button>}
            {t.status === 'draft' && t.canSend && <button type="button" className={secondary} onClick={onEdit}>Edit</button>}
            {t.canSend && <LoadingButton type="button" loading={false} loadingLabel="" onClick={() => setConfirming('send')}>Send</LoadingButton>}
            {t.canReceive && <LoadingButton type="button" loading={false} loadingLabel="" onClick={() => setCounting(true)}>Receive</LoadingButton>}
          </>
        )}
      </div>

      {confirming && (
        <ConfirmModal
          title={confirming === 'send' ? 'Send items' : 'Cancel transfer'}
          message={
            confirming === 'send'
              ? `${pieces(t.items) === 1 ? '1 piece leaves' : `${pieces(t.items)} pieces leave`} the stock of ${t.fromBranchName} now. ${t.toBranchName} gets ${pieces(t.items) === 1 ? 'it' : 'them'} when it confirms receiving.`
              : t.status === 'sent'
                ? `The items go back into the stock of ${t.fromBranchName}. This cannot be undone.`
                : 'This draft will be cancelled. No stock has moved.'
          }
          confirmLabel={confirming === 'send' ? 'Send now' : 'Cancel transfer'}
          onConfirm={async () => {
            await (confirming === 'send' ? onSend() : onCancel()).catch(() => undefined); // already shown
            setConfirming(null);
          }}
          onClose={() => setConfirming(null)}
        />
      )}
    </div>
  );
};

export default TransferDetail;
