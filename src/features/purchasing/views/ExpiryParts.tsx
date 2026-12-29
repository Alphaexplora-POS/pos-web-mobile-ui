import type { PurchaseOrderItem } from '../models/purchaseOrderTypes';
import { remainingOf, type DeliveryLines } from '../viewModels/useDeliveryLines';

const field = 'mt-1 block rounded-md border border-line bg-white px-2 py-1.5 text-sm text-ink-primary';
const label = 'text-xs font-medium text-ink-secondary';

/** The expiry dates of one item in this delivery: 50 pieces for June, 100 for July. */
const ExpiryParts: React.FC<{ item: PurchaseOrderItem; lines: DeliveryLines; disabled: boolean }> = ({ item, lines, disabled }) => {
  const parts = lines.partsOf(item.id);
  const left = remainingOf(item) - lines.arrivingOf(item.id);
  return (
    <fieldset className="rounded-md bg-canvas p-3" disabled={disabled}>
      <legend className="sr-only">Expiry dates of {item.productSku}</legend>
      <div className="space-y-3">
        {parts.map((p, n) => (
          <div key={p.key} className="flex flex-wrap items-end gap-3">
            <label className={label}>
              {item.packSize > 1 ? `Quantity (${item.packName ?? 'pack'})` : 'Quantity'}
              <input
                className={`${field} w-24 text-right`}
                inputMode="numeric"
                value={p.qty}
                onChange={(e) => lines.patch(item.id, p.key, { qty: e.target.value.replace(/\D/g, '') })}
              />
            </label>
            <label className={label}>
              Expiry date
              <input
                type="date"
                className={`${field} w-40`}
                required={Number(p.qty) > 0}
                value={p.expiryDate}
                onChange={(e) => lines.patch(item.id, p.key, { expiryDate: e.target.value })}
              />
            </label>
            <label className={label}>
              Batch no. (optional)
              <input
                className={`${field} w-40`}
                maxLength={60}
                value={p.batchNumber}
                onChange={(e) => lines.patch(item.id, p.key, { batchNumber: e.target.value })}
              />
            </label>
            {parts.length > 1 && (
              <button
                type="button"
                className="py-2 text-sm font-medium text-error hover:underline"
                aria-label={`Remove expiry date ${n + 1} of ${item.productSku}`}
                onClick={() => lines.removePart(item.id, p.key)}
              >
                Remove
              </button>
            )}
          </div>
        ))}
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1">
        <button type="button" className="text-sm font-medium text-brand hover:underline" onClick={() => lines.addPart(item)}>
          + Add another expiry date
        </button>
        {left !== 0 && (
          <p className={`text-xs ${left < 0 ? 'text-error' : 'text-ink-muted'}`} aria-live="polite">
            {left > 0 ? `${left} of ${remainingOf(item)} not entered: they stay on the order` : `${-left} more than the order still expects`}
          </p>
        )}
      </div>
    </fieldset>
  );
};

export default ExpiryParts;
